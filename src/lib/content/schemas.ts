import { z } from "zod";

export const SUPPORTED_LOCALES = ["en", "id"] as const;
export type ContentLocale = (typeof SUPPORTED_LOCALES)[number];

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const YEAR_MONTH_PATTERN = /^\d{4}-\d{2}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidYearMonth(value: string): boolean {
  if (!YEAR_MONTH_PATTERN.test(value)) {
    return false;
  }
  const month = Number(value.split("-")[1]);
  return month >= 1 && month <= 12;
}

function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [yearPart, monthPart, dayPart] = value.split("-");
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export const nonEmptyStringSchema = z.string().trim().min(1, "Must be a non-empty string");

export const isoDateSchema = z
  .string()
  .refine(isValidCalendarDate, "Must be a valid ISO YYYY-MM-DD date");

export const experienceDateSchema = z
  .string()
  .refine(
    (value) => isValidYearMonth(value) || isValidCalendarDate(value),
    "Must be a valid YYYY-MM or YYYY-MM-DD date",
  );

export const slugSchema = z
  .string()
  .regex(SLUG_PATTERN, "Must be a lowercase kebab-case slug (a-z, 0-9, hyphens)");

export const socialLinkSchema = z
  .object({
    id: nonEmptyStringSchema,
    label: nonEmptyStringSchema,
    url: z.string().url("Must be a valid URL"),
  })
  .strict();

export const educationEntrySchema = z
  .object({
    id: nonEmptyStringSchema,
    institution: nonEmptyStringSchema,
    degree: nonEmptyStringSchema,
    period: nonEmptyStringSchema.optional(),
    gpa: nonEmptyStringSchema.optional(),
    description: nonEmptyStringSchema.optional(),
  })
  .strict();

export const skillGroupSchema = z
  .object({
    id: nonEmptyStringSchema,
    category: nonEmptyStringSchema,
    items: z.array(nonEmptyStringSchema).min(1, "Skill group must include at least one item"),
  })
  .strict();

export const certificationEntrySchema = z
  .object({
    id: nonEmptyStringSchema,
    issuer: nonEmptyStringSchema,
    title: nonEmptyStringSchema,
  })
  .strict();

export const profileSchema = z
  .object({
    id: nonEmptyStringSchema,
    name: nonEmptyStringSchema,
    role: nonEmptyStringSchema,
    headline: nonEmptyStringSchema,
    bio: nonEmptyStringSchema,
    location: nonEmptyStringSchema,
    avatar: nonEmptyStringSchema,
    email: z.string().email("Must be a valid email address"),
    socialLinks: z.array(socialLinkSchema),
    education: z.array(educationEntrySchema),
    certifications: z.array(certificationEntrySchema).optional(),
    skills: z.array(skillGroupSchema),
    interests: z.array(nonEmptyStringSchema),
  })
  .strict();

export const experienceItemSchema = z
  .object({
    id: nonEmptyStringSchema,
    company: nonEmptyStringSchema,
    role: nonEmptyStringSchema,
    location: nonEmptyStringSchema.optional(),
    startDate: experienceDateSchema,
    endDate: experienceDateSchema.nullable(),
    current: z.boolean(),
    summary: nonEmptyStringSchema,
    responsibilities: z.array(nonEmptyStringSchema),
    achievements: z.array(nonEmptyStringSchema),
    technologies: z.array(nonEmptyStringSchema),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.endDate !== null && data.endDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "endDate must not be earlier than startDate",
      });
    }
  });

export const experienceCollectionSchema = z
  .object({
    items: z.array(experienceItemSchema),
  })
  .strict()
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.items.forEach((item, index) => {
      if (seen.has(item.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "id"],
          message: `Duplicate experience id "${item.id}"`,
        });
      }
      seen.add(item.id);
    });
  });

export const projectItemSchema = z
  .object({
    id: nonEmptyStringSchema,
    title: nonEmptyStringSchema,
    description: nonEmptyStringSchema,
    technologies: z
      .array(nonEmptyStringSchema)
      .min(1, "Project must include at least one technology"),
    repositoryUrl: z.string().url("Must be a valid URL").optional(),
    demoUrl: z.string().url("Must be a valid URL").optional(),
    previewImage: nonEmptyStringSchema.optional(),
    featured: z.boolean(),
    year: z.number().int().min(1990).max(2100),
  })
  .strict();

export const projectsCollectionSchema = z
  .object({
    items: z.array(projectItemSchema),
  })
  .strict()
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.items.forEach((item, index) => {
      if (seen.has(item.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "id"],
          message: `Duplicate project id "${item.id}"`,
        });
      }
      seen.add(item.id);
    });
  });

export const blogFrontmatterSchema = z
  .object({
    title: nonEmptyStringSchema,
    description: nonEmptyStringSchema,
    publishedAt: isoDateSchema,
    updatedAt: isoDateSchema.optional(),
    tags: z.array(nonEmptyStringSchema),
    featured: z.boolean(),
    draft: z.boolean(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.updatedAt && data.updatedAt < data.publishedAt) {
      ctx.addIssue({
        code: "custom",
        path: ["updatedAt"],
        message: "updatedAt must not be earlier than publishedAt",
      });
    }
  });

const localizedTextMapSchema = z
  .object({
    en: nonEmptyStringSchema.optional(),
    id: nonEmptyStringSchema.optional(),
  })
  .strict();

function getDefinedLocaleKeys(record: { en?: string; id?: string }): ContentLocale[] {
  return SUPPORTED_LOCALES.filter((locale) => record[locale] !== undefined);
}

export const galleryFrontmatterSchema = z
  .object({
    title: localizedTextMapSchema,
    alt: localizedTextMapSchema,
    caption: localizedTextMapSchema,
    category: nonEmptyStringSchema,
    takenAt: isoDateSchema,
    featured: z.boolean(),
    draft: z.boolean(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const titleLocales = getDefinedLocaleKeys(data.title);
    const altLocales = getDefinedLocaleKeys(data.alt);
    const captionLocales = getDefinedLocaleKeys(data.caption);

    if (titleLocales.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message: "At least one locale (en or id) is required",
      });
      return;
    }

    const expected = titleLocales.join(",");
    if (altLocales.join(",") !== expected) {
      ctx.addIssue({
        code: "custom",
        path: ["alt"],
        message: `alt locales (${altLocales.join(", ") || "none"}) must match title locales (${expected})`,
      });
    }
    if (captionLocales.join(",") !== expected) {
      ctx.addIssue({
        code: "custom",
        path: ["caption"],
        message: `caption locales (${captionLocales.join(", ") || "none"}) must match title locales (${expected})`,
      });
    }
  });

export type Profile = z.infer<typeof profileSchema>;
export type ExperienceItem = z.infer<typeof experienceItemSchema>;
export type ExperienceCollection = z.infer<typeof experienceCollectionSchema>;
export type ProjectItem = z.infer<typeof projectItemSchema>;
export type ProjectsCollection = z.infer<typeof projectsCollectionSchema>;
export type BlogFrontmatter = z.infer<typeof blogFrontmatterSchema>;
export type GalleryFrontmatter = z.infer<typeof galleryFrontmatterSchema>;

export function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });
}
