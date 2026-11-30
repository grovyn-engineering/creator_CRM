import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { sendAccountApprovedEmail, sendBrandApprovedEmail } from "../../services/email.service.js";
import * as workspaceRepo from "../workspaces/workspaces.repository.js";

const ARGON2_OPTIONS = {
  algorithm: 2 as const,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

function generateDefaultPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(10);
  let suffix = "";
  for (let i = 0; i < 10; i++) {
    suffix += alphabet[bytes[i]! % alphabet.length];
  }
  return `Grv-${suffix}`;
}

async function verifyAdmin(req: Request, res: Response): Promise<boolean> {
  if (!req.auth) {
    res.status(401).json({
      error: {
        code: "UNAUTHENTICATED",
        message: "You must be signed in to access the admin portal.",
      },
    });
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.auth.userId },
  });

  if (!user || user.role !== "ADMIN") {
    res.status(403).json({
      error: {
        code: "FORBIDDEN",
        message: "Admin privileges required.",
      },
    });
    return false;
  }

  return true;
}

export async function getOverviewStats(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const [
    appStatusCounts,
    totalApplications,
    enquiryStatusCounts,
    totalEnquiries,
    activeCreatorsCount,
    registrationModeSetting,
  ] = await Promise.all([
    prisma.creatorApplication.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    prisma.creatorApplication.count(),
    prisma.brandEnquiry.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    prisma.brandEnquiry.count(),
    prisma.creatorProfile.count({ where: { registrationState: "ACTIVATED" } }),
    prisma.platformSetting.findUnique({ where: { key: "registration.mode" } }),
  ]);

  const appMap: Record<string, number> = {};
  for (const item of appStatusCounts) {
    appMap[item.status] = item._count.status;
  }

  const enquiryMap: Record<string, number> = {};
  for (const item of enquiryStatusCounts) {
    enquiryMap[item.status] = item._count.status;
  }

  res.status(200).json({
    data: {
      applications: {
        total: totalApplications,
        submitted: appMap["SUBMITTED"] || 0,
        underReview: appMap["UNDER_REVIEW"] || 0,
        infoRequested: appMap["ADDITIONAL_INFORMATION_REQUIRED"] || 0,
        approved: appMap["APPROVED"] || 0,
        rejected: appMap["REJECTED"] || 0,
      },
      enquiries: {
        total: totalEnquiries,
        new: enquiryMap["NEW"] || 0,
        inReview: enquiryMap["IN_REVIEW"] || 0,
        contacted: enquiryMap["CONTACTED"] || 0,
        converted: enquiryMap["CONVERTED"] || 0,
        closed: enquiryMap["CLOSED"] || 0,
      },
      creators: {
        active: activeCreatorsCount,
      },
      registrationMode: (registrationModeSetting?.value as string) || "OPEN",
    },
  });
}

export async function listApplications(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { status, category, q, page = "1", limit = "20" } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * pageSize;

  const where: any = {};
  if (status && status !== "ALL") {
    where.status = status;
  }
  if (category && category !== "ALL") {
    where.primaryCategory = category;
  }
  if (q && q.trim()) {
    const search = q.trim();
    where.OR = [
      { reference: { contains: search, mode: "insensitive" } },
      { fullName: { contains: search, mode: "insensitive" } },
      { emailSnapshot: { contains: search, mode: "insensitive" } },
      { locationLabel: { contains: search, mode: "insensitive" } },
      { instagramHandle: { contains: search, mode: "insensitive" } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.creatorApplication.findMany({
      where,
      orderBy: { submittedAt: "desc" },
      skip,
      take: pageSize,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    }),
    prisma.creatorApplication.count({ where }),
  ]);

  res.status(200).json({
    data: {
      items,
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    },
  });
}

export async function getApplicationDetail(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;

  const app = await prisma.creatorApplication.findFirst({
    where: {
      OR: [{ id: String(id) }, { reference: String(id) }],
    },
    include: {
      user: true,
      history: { orderBy: { createdAt: "asc" } },
      infoRequests: { orderBy: { requestedAt: "desc" } },
      internalNotes: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { name: true, email: true } } },
      },
    },
  });

  if (!app) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Application not found." },
    });
    return;
  }

  res.status(200).json({ data: app });
}

export async function startReview(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;

  const app = await prisma.creatorApplication.findUnique({
    where: { id: String(id) },
  });

  if (!app) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Application not found." } });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const resApp = await tx.creatorApplication.update({
      where: { id: app.id },
      data: {
        status: "UNDER_REVIEW",
        reviewStartedAt: app.reviewStartedAt || new Date(),
        reviewerId: req.auth!.userId,
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        fromStatus: app.status,
        toStatus: "UNDER_REVIEW",
        actorType: "ADMIN",
        actorId: req.auth!.userId,
        note: "Review started by admin",
      },
    });

    return resApp;
  });

  res.status(200).json({ data: updated });
}

export async function approveApplication(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;

  const app = await prisma.creatorApplication.findUnique({
    where: { id: String(id) },
    include: { user: true },
  });

  if (!app) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Application not found." } });
    return;
  }

  let shouldGeneratePassword = app.user?.passwordHash === "pending_claim";
  if (!shouldGeneratePassword && app.user && app.status === "APPROVED") {
    // If a prior approval email failed (e.g. before Resend was configured), the user
    // never received their generated password, so issue a fresh default password.
    const previousEmailSent = await prisma.outboxEvent.findFirst({
      where: {
        eventType: "APPLICATION_APPROVED",
        status: "DONE",
        payload: { path: ["applicationId"], equals: app.id },
      },
      select: { id: true },
    });
    if (!previousEmailSent) {
      shouldGeneratePassword = true;
    }
  }

  let defaultPassword: string | undefined;
  let newPasswordHash: string | undefined;
  if (shouldGeneratePassword) {
    defaultPassword = generateDefaultPassword();
    newPasswordHash = await hash(defaultPassword, ARGON2_OPTIONS);
  }

  const { resApp, outboxEventId } = await prisma.$transaction(async (tx) => {
    const resApp = await tx.creatorApplication.update({
      where: { id: app.id },
      data: {
        status: "APPROVED",
        decidedAt: new Date(),
        decidedBy: req.auth!.userId,
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        fromStatus: app.status,
        toStatus: "APPROVED",
        actorType: "ADMIN",
        actorId: req.auth!.userId,
        note: "Application approved",
      },
    });

    if (app.userId) {
      if (newPasswordHash) {
        await tx.user.update({
          where: { id: app.userId },
          data: { passwordHash: newPasswordHash },
        });
      }

      const membership = await tx.workspaceMember.findFirst({
        where: { userId: app.userId },
      });
      if (!membership) {
        const first = app.fullName.trim().split(/\s+/)[0] ?? app.fullName.trim();
        await workspaceRepo.createWorkspaceWithOwner(
          { name: `${first}'s workspace`, ownerId: app.userId },
          tx
        );
      }

      const locationParts = app.locationLabel.split(",").map((s) => s.trim()).filter(Boolean);
      const parsedCity = locationParts[0] || "Raipur";
      const parsedDistrict =
        locationParts.length >= 3 ? locationParts[1]! : locationParts[0] || "Raipur";

      const receivedOutbox = await tx.outboxEvent.findFirst({
        where: {
          eventType: "APPLICATION_RECEIVED",
          payload: { path: ["applicationId"], equals: app.id },
        },
        select: { payload: true },
      });
      const submittedPhone =
        receivedOutbox?.payload &&
        typeof receivedOutbox.payload === "object" &&
        !Array.isArray(receivedOutbox.payload)
          ? (receivedOutbox.payload as Record<string, unknown>).phone
          : undefined;

      await tx.creatorProfile.upsert({
        where: { userId: app.userId },
        create: {
          userId: app.userId,
          applicationReference: app.reference,
          slug: app.fullName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + app.reference.slice(-4).toLowerCase(),
          fullName: app.fullName,
          displayName: app.fullName,
          bio: app.intro || null,
          primaryCategory: app.primaryCategory,
          city: parsedCity,
          district: parsedDistrict,
          socialLinks:
            app.instagramHandle || app.otherLink
              ? {
                  ...(app.instagramHandle ? { instagram: app.instagramHandle } : {}),
                  ...(app.otherLink ? { portfolio: app.otherLink } : {}),
                }
              : undefined,
          collaborationPreferences:
            typeof submittedPhone === "string" && submittedPhone
              ? { contactPhone: submittedPhone }
              : undefined,
          registrationState: "APPROVED",
          isPublic: true,
        },
        update: {
          registrationState: "APPROVED",
          isPublic: true,
        },
      });
    }

    const outbox = await tx.outboxEvent.create({
      data: {
        eventType: "APPLICATION_APPROVED",
        payload: {
          applicationId: app.id,
          reference: app.reference,
          email: app.emailSnapshot,
          userId: app.userId,
        },
        status: "PENDING",
      },
    });

    return { resApp, outboxEventId: outbox.id };
  });

  const emailResult = await sendAccountApprovedEmail({
    to: app.emailSnapshot,
    fullName: app.fullName,
    reference: app.reference,
    defaultPassword,
    loginUrl: `${env.FRONTEND_URL}/login`,
  });

  await prisma.outboxEvent.update({
    where: { id: outboxEventId },
    data: {
      status: emailResult.sent ? "DONE" : "FAILED",
      attempts: 1,
      processedAt: emailResult.sent ? new Date() : null,
      lastError: emailResult.error ?? null,
    },
  });

  res.status(200).json({
    data: resApp,
    emailSent: emailResult.sent,
    ...(emailResult.sent ? {} : { emailError: emailResult.error }),
  });
}

export async function rejectApplication(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;
  const { reasonCode = "NOT_A_FIT_CURRENTLY", reasonNote } = req.body || {};

  const app = await prisma.creatorApplication.findUnique({
    where: { id: String(id) },
  });

  if (!app) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Application not found." } });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const resApp = await tx.creatorApplication.update({
      where: { id: app.id },
      data: {
        status: "REJECTED",
        decidedAt: new Date(),
        decidedBy: req.auth!.userId,
        rejectionReasonCode: String(reasonCode),
        rejectionReasonNote: reasonNote ? String(reasonNote) : null,
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        fromStatus: app.status,
        toStatus: "REJECTED",
        actorType: "ADMIN",
        actorId: req.auth!.userId,
        note: reasonNote || `Rejected: ${reasonCode}`,
      },
    });

    await tx.outboxEvent.create({
      data: {
        eventType: "APPLICATION_REJECTED",
        payload: {
          applicationId: app.id,
          reference: app.reference,
          email: app.emailSnapshot,
          reasonCode,
        },
        status: "PENDING",
      },
    });

    return resApp;
  });

  res.status(200).json({ data: updated });
}

export async function requestInfo(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;
  const { message } = req.body || {};

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    res.status(422).json({
      error: { code: "VALIDATION_FAILED", message: "A message explaining what information is needed is required." },
    });
    return;
  }

  const app = await prisma.creatorApplication.findUnique({
    where: { id: String(id) },
  });

  if (!app) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Application not found." } });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.applicationInfoRequest.create({
      data: {
        applicationId: app.id,
        requestedBy: req.auth!.userId,
        message: message.trim(),
        status: "OPEN",
      },
    });

    const resApp = await tx.creatorApplication.update({
      where: { id: app.id },
      data: {
        status: "ADDITIONAL_INFORMATION_REQUIRED",
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        fromStatus: app.status,
        toStatus: "ADDITIONAL_INFORMATION_REQUIRED",
        actorType: "ADMIN",
        actorId: req.auth!.userId,
        note: `Additional information requested: ${message.trim().slice(0, 100)}...`,
      },
    });

    await tx.outboxEvent.create({
      data: {
        eventType: "APPLICATION_INFO_REQUESTED",
        payload: {
          applicationId: app.id,
          reference: app.reference,
          email: app.emailSnapshot,
          message: message.trim(),
        },
        status: "PENDING",
      },
    });

    return resApp;
  });

  res.status(200).json({ data: updated });
}

export async function addApplicationNote(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;
  const { body } = req.body || {};

  if (!body || typeof body !== "string" || body.trim().length === 0) {
    res.status(422).json({
      error: { code: "VALIDATION_FAILED", message: "Note body cannot be empty." },
    });
    return;
  }

  const note = await prisma.internalNote.create({
    data: {
      applicationId: String(id),
      authorId: req.auth!.userId,
      body: body.trim(),
    },
    include: { author: { select: { name: true, email: true } } },
  });

  res.status(201).json({ data: note });
}

export async function listBrandEnquiries(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { status, q, page = "1", limit = "20" } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * pageSize;

  const where: any = {};
  if (status && status !== "ALL") {
    where.status = status;
  }
  if (q && q.trim()) {
    const search = q.trim();
    where.OR = [
      { reference: { contains: search, mode: "insensitive" } },
      { businessName: { contains: search, mode: "insensitive" } },
      { contactPerson: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.brandEnquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: {
        notes: {
          orderBy: { createdAt: "desc" },
          include: { author: { select: { name: true, email: true } } },
        },
      },
    }),
    prisma.brandEnquiry.count({ where }),
  ]);

  res.status(200).json({
    data: {
      items,
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    },
  });
}

export async function updateBrandEnquiry(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;
  const { status, assignedTo, nextFollowUpAt, lastContactedAt, closedReason } = req.body || {};

  const updated = await prisma.brandEnquiry.update({
    where: { id: String(id) },
    data: {
      status: status !== undefined ? status : undefined,
      assignedTo: assignedTo !== undefined ? assignedTo : undefined,
      nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : undefined,
      lastContactedAt: lastContactedAt ? new Date(lastContactedAt) : undefined,
      closedReason: closedReason !== undefined ? closedReason : undefined,
    },
  });

  res.status(200).json({ data: updated });
}

export async function addBrandEnquiryNote(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;
  const { body } = req.body || {};

  if (!body || typeof body !== "string" || body.trim().length === 0) {
    res.status(422).json({
      error: { code: "VALIDATION_FAILED", message: "Note body cannot be empty." },
    });
    return;
  }

  const note = await prisma.internalNote.create({
    data: {
      enquiryId: String(id),
      authorId: req.auth!.userId,
      body: body.trim(),
    },
    include: { author: { select: { name: true, email: true } } },
  });

  res.status(201).json({ data: note });
}

/**
 * Convert a brand enquiry into a full BRAND user account.
 * Generates a default password, creates User + BrandProfile + Workspace,
 * marks the enquiry CONVERTED, and emails the credentials via Resend.
 */
export async function approveBrandEnquiry(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;

  const enquiry = await prisma.brandEnquiry.findUnique({
    where: { id: String(id) },
  });

  if (!enquiry) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Enquiry not found." },
    });
    return;
  }

  // Check if a user with this email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: enquiry.email.trim().toLowerCase() },
  });

  if (existingUser) {
    res.status(409).json({
      error: {
        code: "USER_EXISTS",
        message: `A user account already exists for ${enquiry.email}. Update the enquiry status manually.`,
      },
    });
    return;
  }

  const defaultPassword = generateDefaultPassword();
  const passwordHash = await hash(defaultPassword, ARGON2_OPTIONS);
  const trimmedEmail = enquiry.email.trim().toLowerCase();

  const result = await prisma.$transaction(async (tx) => {
    // 1. Create user
    const user = await tx.user.create({
      data: {
        email: trimmedEmail,
        name: enquiry.contactPerson,
        passwordHash,
        role: "BRAND",
      },
    });

    // 2. Create workspace
    await workspaceRepo.createWorkspaceWithOwner(
      { name: `${enquiry.businessName}`, ownerId: user.id },
      tx
    );

    // 3. Create brand profile
    await tx.brandProfile.create({
      data: {
        userId: user.id,
        businessName: enquiry.businessName,
        contactPerson: enquiry.contactPerson,
        businessEmail: trimmedEmail,
        industry: enquiry.industry,
        website: enquiry.websiteUrl ?? undefined,
        location: enquiry.locationLabel ?? "Chhattisgarh",
        description: enquiry.message,
        isVerified: true,
      },
    });

    // 4. Mark enquiry as CONVERTED
    const updated = await tx.brandEnquiry.update({
      where: { id: enquiry.id },
      data: {
        status: "CONVERTED",
        assignedTo: req.auth!.userId,
        lastContactedAt: new Date(),
      },
    });

    // 5. Outbox event
    const outbox = await tx.outboxEvent.create({
      data: {
        eventType: "BRAND_ENQUIRY_CONVERTED",
        payload: {
          enquiryId: enquiry.id,
          reference: enquiry.reference,
          email: trimmedEmail,
          userId: user.id,
        },
        status: "PENDING",
      },
    });

    return { enquiry: updated, userId: user.id, outboxEventId: outbox.id };
  });

  // 6. Send email
  const emailResult = await sendBrandApprovedEmail({
    to: trimmedEmail,
    contactPerson: enquiry.contactPerson,
    businessName: enquiry.businessName,
    reference: enquiry.reference ?? `ENQ-${enquiry.id.slice(-8)}`,
    defaultPassword,
    loginUrl: `${env.FRONTEND_URL}/login`,
  });

  await prisma.outboxEvent.update({
    where: { id: result.outboxEventId },
    data: {
      status: emailResult.sent ? "DONE" : "FAILED",
      attempts: 1,
      processedAt: emailResult.sent ? new Date() : null,
      lastError: emailResult.error ?? null,
    },
  });

  res.status(200).json({
    data: result.enquiry,
    emailSent: emailResult.sent,
    ...(emailResult.sent ? {} : { emailError: emailResult.error }),
  });
}

/**
 * Permanently delete a creator application and its associated non-admin user account,
 * workspace, and creator profile.
 */
export async function deleteCreatorApplication(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;
  const app = await prisma.creatorApplication.findUnique({
    where: { id: String(id) },
    include: { user: { select: { id: true, role: true } } },
  });

  if (!app) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Application not found." },
    });
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.creatorApplication.delete({ where: { id: app.id } });

    if (app.user && app.user.role !== "ADMIN") {
      await tx.workspace.deleteMany({ where: { ownerId: app.user.id } });
      await tx.user.delete({ where: { id: app.user.id } });
    }
  });

  res.status(200).json({ data: { deleted: true, id: app.id } });
}

/**
 * Permanently delete a brand enquiry and its associated BRAND user account,
 * workspace, and brand profile (if converted).
 */
export async function deleteBrandEnquiry(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const { id } = req.params;
  const enquiry = await prisma.brandEnquiry.findUnique({
    where: { id: String(id) },
  });

  if (!enquiry) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Enquiry not found." },
    });
    return;
  }

  const trimmedEmail = enquiry.email.trim().toLowerCase();

  await prisma.$transaction(async (tx) => {
    await tx.brandEnquiry.delete({ where: { id: enquiry.id } });

    const brandUser = await tx.user.findUnique({
      where: { email: trimmedEmail },
      select: { id: true, role: true },
    });

    if (brandUser && brandUser.role === "BRAND") {
      await tx.workspace.deleteMany({ where: { ownerId: brandUser.id } });
      await tx.user.delete({ where: { id: brandUser.id } });
    }
  });

  res.status(200).json({ data: { deleted: true, id: enquiry.id } });
}

export async function getQueueStatus(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  const modeSetting = await prisma.platformSetting.findUnique({
    where: { key: "registration.mode" },
  });

  const waitingCount = await prisma.creatorApplication.count({
    where: { status: "WAITING_FOR_CAPACITY" },
  });

  res.status(200).json({
    data: {
      registrationMode: (modeSetting?.value as string) || "OPEN",
      waitingQueueLength: waitingCount,
    },
  });
}

export async function pauseRegistration(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  await prisma.platformSetting.upsert({
    where: { key: "registration.mode" },
    create: {
      key: "registration.mode",
      value: "PAUSED",
      updatedBy: req.auth!.userId,
    },
    update: {
      value: "PAUSED",
      updatedBy: req.auth!.userId,
    },
  });

  res.status(200).json({
    data: {
      mode: "PAUSED",
      message: "Registration paused. Inbound creator applications will receive HTTP 503 with friendly retry.",
    },
  });
}

export async function resumeRegistration(req: Request, res: Response) {
  if (!(await verifyAdmin(req, res))) return;

  await prisma.platformSetting.upsert({
    where: { key: "registration.mode" },
    create: {
      key: "registration.mode",
      value: "OPEN",
      updatedBy: req.auth!.userId,
    },
    update: {
      value: "OPEN",
      updatedBy: req.auth!.userId,
    },
  });

  res.status(200).json({
    data: {
      mode: "OPEN",
      message: "Registration resumed. Inbound creator applications are now open.",
    },
  });
}
