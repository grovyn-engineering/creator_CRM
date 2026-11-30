import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { prisma } from "../../config/prisma.js";
import { generateReference, hashIp, hashToken } from "./helpers.js";

const VALID_LOCATIONS = [
  "Raipur",
  "Bhilai",
  "Durg",
  "Bilaspur",
  "Jagdalpur",
  "Bastar",
  "Korba",
  "Raigarh",
  "Surguja",
  "Another district in Chhattisgarh",
  "Outside Chhattisgarh",
];

export async function submitCreatorApplication(req: Request, res: Response) {
  const {
    submissionId,
    source = "creator.grovyn.in",
    name,
    fullName,
    email,
    category,
    location,
    city,
    instagram,
    link,
    otherLink,
    intro,
    phone,
    consent,
    consentVersion,
    ageConfirmed,
    website_hp,
  } = req.body || {};

  if (website_hp && String(website_hp).trim().length > 0) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "Invalid submission." } });
    return;
  }

  const resolvedName = typeof fullName === "string" && fullName.trim() ? fullName : name;
  const resolvedLink = typeof otherLink === "string" && otherLink.trim() ? otherLink : link;
  const resolvedAgeConfirmed = ageConfirmed === undefined ? true : ageConfirmed === true;
  const resolvedConsent =
    consent === true ||
    (typeof consentVersion === "string" && consentVersion.trim().length > 0);
  const cleanPhone =
    typeof phone === "string" ? phone.replace(/[\s-]/g, "").trim() : "";

  // 1. Check registration mode setting
  const modeSetting = await prisma.platformSetting.findUnique({
    where: { key: "registration.mode" },
  });
  if (modeSetting && modeSetting.value === "PAUSED") {
    res.setHeader("Retry-After", "600");
    res.status(503).json({
      error: {
        code: "REGISTRATION_PAUSED",
        message: "Applications are paused for a short while. Your details are still here. Please try again in a few minutes.",
      },
    });
    return;
  }

  // 2. Client validation
  const errors: Record<string, string> = {};

  if (!submissionId || typeof submissionId !== "string") {
    errors.submissionId = "A unique submission ID is required.";
  }
  if (!resolvedName || typeof resolvedName !== "string" || resolvedName.trim().length < 2 || resolvedName.trim().length > 80) {
    errors.name = "Full name is required (2-80 characters).";
    errors.fullName = errors.name;
  }
  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (!category || typeof category !== "string") {
    errors.category = "Please choose a primary category from the list.";
  }
  if (!location || typeof location !== "string") {
    errors.location = "Please select your city or district.";
  }
  const rawIg = typeof instagram === "string" ? instagram.trim() : "";
  let normalisedIg = "";
  if (rawIg) {
    const m = rawIg.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i);
    const handle = m ? m[1]! : rawIg.replace(/^@+/, "");
    if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
      errors.instagram = "That doesn't look like an Instagram handle. Use letters, numbers, dots or underscores.";
    } else {
      normalisedIg = handle.toLowerCase();
    }
  }
  const rawLink = typeof resolvedLink === "string" ? resolvedLink.trim() : "";
  if (rawLink && !/^https?:\/\/\S+\.\S+/.test(rawLink)) {
    errors.otherLink = "Please enter a full link starting with https://";
    errors.link = errors.otherLink;
  } else if (!rawIg && !rawLink) {
    errors.instagram = "Please add your Instagram handle or a link to your work.";
    errors.otherLink = errors.instagram;
  }
  if (cleanPhone && !/^(\+91)?[6-9]\d{9}$/.test(cleanPhone) && !/^\+\d{8,15}$/.test(cleanPhone)) {
    errors.phone = "Please enter a valid phone number, or leave it empty.";
  }
  if (!resolvedAgeConfirmed) {
    errors.ageConfirmed = "Grovyn is currently open to creators aged 18 and over.";
  }
  if (!resolvedConsent) {
    errors.consent = "Consent is required to submit your application.";
  }
  if (intro && typeof intro === "string" && intro.length > 300) {
    errors.intro = "Introduction must be 300 characters or less.";
  }

  if (Object.keys(errors).length > 0) {
    res.status(422).json({
      error: {
        code: "VALIDATION_FAILED",
        message: "Please check the highlighted fields.",
        fields: errors,
      },
    });
    return;
  }

  const trimmedEmail = email.trim().toLowerCase();
  const trimmedName = resolvedName.trim();
  const cleanInstagram = normalisedIg || null;
  const resolvedLocation =
    city && typeof city === "string" && city.trim()
      ? `${city.trim()}, ${location.trim()}`
      : location.trim();

  // 3. Idempotent replay by submissionId
  const existingBySubId = await prisma.creatorApplication.findUnique({
    where: { submissionId },
  });
  if (existingBySubId) {
    res.status(200).json({
      reference: existingBySubId.reference,
      data: {
        reference: existingBySubId.reference,
        status: existingBySubId.status,
        submittedAt: existingBySubId.submittedAt,
        nextStep: "CHECK_EMAIL_TO_CLAIM_ACCOUNT",
      },
    });
    return;
  }

  // 4. Duplicate application check by email
  const existingUser = await prisma.user.findUnique({
    where: { email: trimmedEmail },
    include: {
      creatorApplications: {
        orderBy: { submittedAt: "desc" },
        take: 1,
      },
    },
  });

  if (existingUser && existingUser.creatorApplications.length > 0) {
    const latestApp = existingUser.creatorApplications[0]!;
    if (["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED", "ADDITIONAL_INFORMATION_REQUIRED", "APPROVED"].includes(latestApp.status)) {
      res.status(409).json({
        error: {
          code: "APPLICATION_EXISTS",
          message: "An application already exists for this email. We've sent the status link to that address.",
        },
      });
      return;
    }
  }

  // 5. Generate Reference: GRV-A-XXXX-XXXX
  let reference = generateReference("GRV-A");
  for (let attempt = 0; attempt < 5; attempt++) {
    const refExists = await prisma.creatorApplication.findUnique({
      where: { reference },
    });
    if (!refExists) break;
    reference = generateReference("GRV-A");
  }

  const ip = req.ip || "127.0.0.1";
  const ipHmac = hashIp(ip);
  const userAgent = req.headers["user-agent"] || null;

  // 6. Database Transaction
  const result = await prisma.$transaction(async (tx) => {
    // Upsert User
    let user = existingUser;
    if (!user) {
      user = await tx.user.create({
        data: {
          email: trimmedEmail,
          name: trimmedName,
          passwordHash: "pending_claim",
          role: "CREATOR",
        },
        include: { creatorApplications: true },
      });
    }

    // Insert CreatorApplication
    const app = await tx.creatorApplication.create({
      data: {
        reference,
        submissionId,
        userId: user.id,
        status: "SUBMITTED",
        fullName: trimmedName,
        emailSnapshot: trimmedEmail,
        primaryCategory: category.trim(),
        locationLabel: resolvedLocation,
        instagramHandle: cleanInstagram,
        otherLink: rawLink || null,
        intro: intro ? String(intro).trim() : null,
        ageConfirmed: resolvedAgeConfirmed,
        consentVersion: typeof consentVersion === "string" ? consentVersion : "2026-11-v1",
        source: String(source),
        ipHmac,
        userAgent,
      },
    });

    // History record
    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        fromStatus: null,
        toStatus: "SUBMITTED",
        actorType: "PUBLIC",
        note: cleanPhone
          ? `Application submitted from ${source} (phone: ${cleanPhone})`
          : `Application submitted from ${source}`,
      },
    });

    // 72-hour claim token
    const claimRawToken = randomBytes(32).toString("base64url");
    const claimTokenHash = hashToken(claimRawToken);
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

    await tx.authToken.create({
      data: {
        userId: user.id,
        purpose: "CLAIM",
        tokenHash: claimTokenHash,
        expiresAt,
      },
    });

    // Outbox notification
    await tx.outboxEvent.create({
      data: {
        eventType: "APPLICATION_RECEIVED",
        payload: {
          applicationId: app.id,
          reference: app.reference,
          email: trimmedEmail,
          phone: cleanPhone || null,
          claimToken: claimRawToken,
        },
        status: "PENDING",
      },
    });

    return app;
  });

  res.status(201).json({
    reference: result.reference,
    data: {
      reference: result.reference,
      status: result.status,
      submittedAt: result.submittedAt,
      nextStep: "CHECK_EMAIL_TO_CLAIM_ACCOUNT",
    },
  });
}
