import type { Request, Response } from "express";
import { prisma } from "../../config/prisma.js";
import { generateReference } from "./helpers.js";

export async function submitBrandEnquiry(req: Request, res: Response) {
  const {
    submissionId,
    source = "creator.grovyn.in",
    businessName,
    brandName,
    company,
    contactPerson,
    contactName,
    name,
    email,
    workEmail,
    phone,
    businessType = "DIRECT_BRAND",
    websiteUrl,
    website,
    locationLabel,
    city,
    collaborationType,
    creatorCategory,
    budgetRange,
    budget,
    timeline,
    message,
    industry = "Brand Collaboration",
    website_hp,
  } = req.body || {};

  if (website_hp && String(website_hp).trim().length > 0) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "Invalid submission." } });
    return;
  }

  const resolvedBusinessName = (businessName || brandName || company || "").trim();
  const resolvedContactPerson = (contactPerson || contactName || name || "").trim();
  const resolvedEmail = (email || workEmail || "").trim().toLowerCase();
  const rawMessage = (message || "").trim();
  const resolvedMessage =
    timeline && typeof timeline === "string" && timeline.trim()
      ? `${rawMessage}\n\nTimeline: ${timeline.trim()}`
      : rawMessage;
  const resolvedWebsiteUrl = websiteUrl || website;
  const resolvedLocationLabel = locationLabel || city;
  const resolvedCollaborationType = collaborationType || creatorCategory;
  const resolvedBudgetRange = budgetRange || budget;
  const cleanPhone =
    typeof phone === "string" ? phone.replace(/[\s-]/g, "").trim() : "";

  // 1. Validation
  const errors: Record<string, string> = {};

  if (!resolvedBusinessName || resolvedBusinessName.length > 120) {
    errors.businessName = "Business or brand name is required (1-120 characters).";
    errors.company = errors.businessName;
  }
  if (!resolvedContactPerson || resolvedContactPerson.length > 80) {
    errors.contactPerson = "Contact person name is required (1-80 characters).";
    errors.name = errors.contactPerson;
  }
  if (!resolvedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
    errors.email = "Please enter a valid work email address.";
  }
  if (cleanPhone && !/^(\+91)?[6-9]\d{9}$/.test(cleanPhone) && !/^\+\d{8,15}$/.test(cleanPhone)) {
    errors.phone = "Please enter a valid phone number, or leave it empty.";
  }
  if (city !== undefined && (!resolvedLocationLabel || String(resolvedLocationLabel).trim().length < 2)) {
    errors.city = "Please enter your city.";
  }
  if (industry !== undefined && (!industry || String(industry).trim().length === 0)) {
    errors.industry = "Please choose your industry.";
  }
  if (creatorCategory !== undefined && (!creatorCategory || String(creatorCategory).trim().length === 0)) {
    errors.creatorCategory = "Please choose the creators you need.";
  }
  if (budget !== undefined && (!budget || String(budget).trim().length === 0)) {
    errors.budget = "Please choose a budget range.";
  }
  if (timeline !== undefined && (!timeline || String(timeline).trim().length === 0)) {
    errors.timeline = "Please choose when you need this.";
  }
  if (!rawMessage || rawMessage.length < 10 || rawMessage.length > 2000) {
    errors.message = "Message must be between 10 and 2000 characters.";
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

  // 2. Idempotent check by submissionId
  if (submissionId && typeof submissionId === "string") {
    const existing = await prisma.brandEnquiry.findUnique({
      where: { submissionId },
    });
    if (existing) {
      res.status(200).json({
        reference: existing.reference,
        data: {
          reference: existing.reference,
          status: existing.status,
          message: "Thank you! Our brand partnership team will reach out within 1 business day.",
          submittedAt: existing.createdAt,
        },
      });
      return;
    }
  }

  // 3. Duplicate check within 24 hours
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentDuplicate = await prisma.brandEnquiry.findFirst({
    where: {
      email: resolvedEmail,
      businessName: { equals: resolvedBusinessName, mode: "insensitive" },
      createdAt: { gte: twentyFourHoursAgo },
    },
  });

  if (recentDuplicate) {
    res.status(409).json({
      error: {
        code: "RECENT_ENQUIRY_EXISTS",
        message: "We've already received an enquiry from your organization recently. Our team will get back to you shortly.",
      },
    });
    return;
  }

  // 4. Generate Reference: GRV-B-XXXX-XXXX
  let reference = generateReference("GRV-B");
  for (let attempt = 0; attempt < 5; attempt++) {
    const refExists = await prisma.brandEnquiry.findUnique({
      where: { reference },
    });
    if (!refExists) break;
    reference = generateReference("GRV-B");
  }

  // 5. Database Transaction
  const enquiry = await prisma.$transaction(async (tx) => {
    const created = await tx.brandEnquiry.create({
      data: {
        reference,
        submissionId: submissionId ? String(submissionId) : null,
        businessName: resolvedBusinessName,
        contactPerson: resolvedContactPerson,
        email: resolvedEmail,
        phone: cleanPhone || null,
        industry: String(industry),
        budgetRange: resolvedBudgetRange ? String(resolvedBudgetRange).trim() : null,
        businessType: String(businessType),
        websiteUrl: resolvedWebsiteUrl ? String(resolvedWebsiteUrl).trim() : null,
        locationLabel: resolvedLocationLabel ? String(resolvedLocationLabel).trim() : null,
        collaborationType: resolvedCollaborationType ? String(resolvedCollaborationType).trim() : null,
        message: resolvedMessage,
        source: String(source),
        status: "NEW",
      },
    });

    await tx.outboxEvent.create({
      data: {
        eventType: "BRAND_ENQUIRY_RECEIVED",
        payload: {
          enquiryId: created.id,
          reference: created.reference,
          businessName: created.businessName,
          email: created.email,
          contactPerson: created.contactPerson,
        },
        status: "PENDING",
      },
    });

    return created;
  });

  res.status(201).json({
    reference: enquiry.reference,
    data: {
      reference: enquiry.reference,
      status: enquiry.status,
      message: "Thank you! Our brand partnership team will reach out within 1 business day.",
      submittedAt: enquiry.createdAt,
    },
  });
}
