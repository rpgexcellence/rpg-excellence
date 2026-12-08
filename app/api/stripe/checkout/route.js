import { getLeadershipEdition, leadershipPaymentMetadata, getPurchasedLeadershipEdition } from "../../../../lib/leadership-publication.mjs";
import { getLeadershipFileAvailability } from "../../../../lib/leadership-publication-storage";
import { ISO19011_CODE, hasIso19011ComplimentaryAccess } from "../../../../lib/iso19011-publication.mjs";
import { iso19011FileIsReady } from "../../../../lib/iso19011-publication-storage";
import { ISO45001_CODE } from "../../../../lib/iso45001-publication.mjs";
import { iso45001BundleIsReady } from "../../../../lib/iso45001-publication-storage";
import { ISO14001_CODE } from "../../../../lib/iso14001-publication.mjs";
import { iso14001BundleIsReady } from "../../../../lib/iso14001-publication-storage";
import Stripe from "stripe";
import { resolveScenarioTrainingTracks } from "../../../../lib/scenario-training-access.mjs";
import { scenarioTrainingIsReady } from "../../../../lib/scenario-training-storage";
import { SCENARIO_PURCHASE, scenarioProduct, scenarioProductPath } from "../../../../lib/scenario-training.mjs";
import { EIGHT_D_CODE } from "../../../../lib/eight-d-publication.mjs";
import { eightDFilesAreReady } from "../../../../lib/eight-d-publication-storage";
import { GLOBAL_ISO9001_CODE } from "../../../../lib/global-iso9001-publication.mjs";
import { iso17025BundleIsReady } from "../../../../lib/iso17025-publication-storage";
import { globalIso9001FilesAreReady } from "../../../../lib/global-iso9001-publication-storage";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { getPublication } from "../../../../lib/publications.mjs";
import { createClient } from "../../../../lib/supabase/server";
function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}
const TEST_PRICE_IDS = {
  starter: "price_1U5WlUD5EtNcxgfBEIP28fEM",
  professional: "price_1U5WmDD5EtNcxgfBl5BaxRHe",
  consultant: "price_1U5WmuD5EtNcxgfB5KYndk8X",
};
const LIVE_PRICE_ENV = {
  starter: "STRIPE_PRICE_STARTER",
  professional: "STRIPE_PRICE_PROFESSIONAL",
  consultant: "STRIPE_PRICE_CONSULTANT",
};
function getSubscriptionPriceId(plan) {
  const configured = process.env[LIVE_PRICE_ENV[plan]];
  if (configured) {
    return configured;
  }
  if (process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) {
    return TEST_PRICE_IDS[plan] || null;
  }
  return null;
}
const ASSESSMENT_STANDARDS = [
  "ISO 9001:2026",
  "ISO 9001:2015/Amd 1:2024",
  "ISO 14001:2026",
  "ISO 45001:2018",
  "ISO/IEC 27001:2022",
  "ISO/IEC 17024:2026",
  "ISO/IEC 17025:2017",
  "ISO 22301:2019",
];
const TRAINING_PRODUCTS = {
  "risk-assessment-initial": "RA-INITIAL-001",
  "risk-assessment-refresher": "RA-REFRESHER-001",
  "internal-auditor-refresher": "IA-REFRESHER-001",
  "rca-8d-practitioner": "RCA-8D-001",
};
function getTrainingPaths(courseCode) {
  if (courseCode?.startsWith("RCA-")) {
    return {
      academy: "/portal/rca/training",
      publicCatalogue: "/en/rca-8d-training",
    };
  }
  if (courseCode?.startsWith("IA-")) {
    return {
      academy: "/portal/internal-audit/training",
      publicCatalogue: "/en/internal-audit-training",
    };
  }
  return {
    academy: "/portal/health-safety/training",
    publicCatalogue: "/en/hs-hub/training",
  };
}
export async function POST(request) {
  try {
    const stripe = getStripe();
    // -----------------------------------------------
    // VERIFY SIGNED-IN USER
    // -----------------------------------------------

    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      return Response.json(
        {
          error: "Please sign in before starting checkout.",
        },
        {
          status: 401,
        },
      );
    }

    // -----------------------------------------------
    // READ SELECTED PLAN
    // -----------------------------------------------

    const body = await request.json();
    const purchaseType = [
      "single_assessment",
      "standalone_soa",
      "training_course",
      "digital_publication",
      SCENARIO_PURCHASE,
    ].includes(body?.purchaseType)
      ? body.purchaseType
      : "subscription";
    if (purchaseType === SCENARIO_PURCHASE) {
      const code = typeof body.course === "string" ? body.course : "";
      const product = scenarioProduct(code);
      if (!product) return Response.json({ error: "Unknown scenario training product." }, { status: 400 });

      const coursePath = scenarioProductPath(code);
      const access = await resolveScenarioTrainingTracks(user, () => stripe);
      if (product.tracks.every(track => access.has(track))) {
        return Response.json({ enrolmentUrl: coursePath }, { status: 409 });
      }

      if (!(await scenarioTrainingIsReady())) {
        return Response.json({ error: "Scenario training checkout is temporarily unavailable." }, { status: 503 });
      }

      const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://www.rpgexcellence.com";
      const metadata = { purchase_type: SCENARIO_PURCHASE, course: code, learner_id: user.id };
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: user.email ?? undefined,
        client_reference_id: user.id,
        success_url: origin + coursePath + "?session_id={CHECKOUT_SESSION_ID}",
        cancel_url: origin + "/en/pricing?tab=training#scenario-practice",
        metadata,
        payment_intent_data: { metadata },
        line_items: [{
          quantity: 1,
          price_data: {
            currency: "gbp",
            unit_amount: product.pence,
            product_data: { name: product.name },
          },
        }],
      });
      return Response.json({ url: session.url });
    }
    const publicationCode =
      typeof body?.publication === "string" ? body.publication.trim() : "";
    if (
      purchaseType === "digital_publication" &&
      !getPublication(publicationCode)
    ) {
      return Response.json(
        {
          error: "Unknown publication.",
        },
        {
          status: 400,
        },
      );
    }
    if (
      purchaseType === "digital_publication" &&
      publicationCode === EIGHT_D_CODE &&
      !(await eightDFilesAreReady())
    ) {
      return Response.json(
        { error: "This publication is temporarily unavailable." },
        { status: 503 },
      );
    }
    if (purchaseType === "digital_publication" && publicationCode === GLOBAL_ISO9001_CODE) {
      if (!(await globalIso9001FilesAreReady())) {
        return Response.json({ error: "This publication is temporarily unavailable." }, { status: 503 });
      }
      if (isPlatformOwner(user)) {
        return Response.json({ error: "Your account already has complimentary access to this publication." }, { status: 409 });
      }
    }
    if (purchaseType === "digital_publication" && publicationCode === ISO19011_CODE) {
      if (!(await iso19011FileIsReady())) {
        return Response.json({ error: "This publication is temporarily unavailable." }, { status: 503 });
      }
      if (hasIso19011ComplimentaryAccess(user)) {
        return Response.json({ error: "Your account already has complimentary access to this publication." }, { status: 409 });
      }
    }
    if (purchaseType === "digital_publication" && publicationCode === ISO45001_CODE) {
      if (!(await iso45001BundleIsReady())) {
        return Response.json({ error: "This publication is temporarily unavailable." }, { status: 503 });
      }
      if (isPlatformOwner(user)) {
        return Response.json({ error: "Your account already has complimentary access to this publication." }, { status: 409 });
      }
    }
    if (purchaseType === "digital_publication" && publicationCode === ISO14001_CODE) {
      if (!(await iso14001BundleIsReady())) {
        return Response.json({ error: "This publication is temporarily unavailable." }, { status: 503 });
      }
      if (isPlatformOwner(user)) {
        return Response.json({ error: "Your account already has complimentary access to this publication." }, { status: 409 });
      }
    }
    const leadershipEdition = purchaseType === "digital_publication" ? getLeadershipEdition(publicationCode) : null;
    if (leadershipEdition) {
      if (isPlatformOwner(user)) {
        return Response.json({ error: "Your account already has complimentary access." }, { status: 409 });
      }
      const [files, trainingReady, purchase] = await Promise.all([
        getLeadershipFileAvailability(leadershipEdition.files),
        leadershipEdition.training ? scenarioTrainingIsReady() : true,
        getPurchasedLeadershipEdition(stripe, user.id, null, leadershipEdition.store),
      ]);
      if (purchase && purchase.rank >= leadershipEdition.rank) {
        return Response.json({ error: "Your account already has access to this edition." }, { status: 409 });
      }
      if (!trainingReady || !leadershipEdition.files.every(file => files[file])) {
        return Response.json({ error: "This edition is temporarily unavailable." }, { status: 503 });
      }
    }
    const plan = typeof body?.plan === "string" ? body.plan.trim().toLowerCase() : "";
    const priceId = getSubscriptionPriceId(plan);
    const standard = typeof body?.standard === "string" ? body.standard.trim() : "";
    const trainingProduct =
      typeof body?.course === "string" ? body.course.trim().toLowerCase() : "";
    const trainingCourseCode = TRAINING_PRODUCTS[trainingProduct] || null;
    if (
      purchaseType === "single_assessment" &&
      !ASSESSMENT_STANDARDS.includes(standard)
    ) {
      return Response.json(
        {
          error: "Invalid assessment standard.",
        },
        {
          status: 400,
        },
      );
    }
    if (purchaseType === "subscription" && !priceId) {
      return Response.json(
        {
          error: "This subscription plan is not configured for live checkout.",
        },
        {
          status: 400,
        },
      );
    }
    if (purchaseType === "training_course" && !trainingCourseCode) {
      return Response.json(
        {
          error: "Invalid training course.",
        },
        {
          status: 400,
        },
      );
    }
    let trainingCourse = null;
    if (purchaseType === "training_course") {
      const { data, error } = await supabase
        .from("hs_training_courses")
        .select(
          "id,course_code,title,description,price_pence,currency,validity_months,academy_code,published_at",
        )
        .eq("course_code", trainingCourseCode)
        .eq("active", true)
        .not("published_at", "is", null)
        .maybeSingle();
      if (error) throw new Error("Unable to load training course: " + error.message);
      if (!data)
        return Response.json(
          {
            error: "Training course is not currently available.",
          },
          {
            status: 404,
          },
        );
      if (
        !Number.isInteger(data.price_pence) ||
        data.price_pence <= 0 ||
        data.currency !== "gbp"
      ) {
        return Response.json(
          {
            error: "Training course pricing is not configured.",
          },
          {
            status: 503,
          },
        );
      }
      trainingCourse = data;
      const { data: existing, error: existingError } = await supabase
        .from("hs_training_enrolments")
        .select("id,status,expires_at")
        .eq("learner_id", user.id)
        .eq("course_id", data.id)
        .in("status", [
          "not_started",
          "in_progress",
          "assessment_due",
          "failed",
          "passed",
        ])
        .order("created_at", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();
      if (existingError)
        throw new Error("Unable to check training access: " + existingError.message);
      const accessCurrent =
        existing &&
        (!existing.expires_at || new Date(existing.expires_at) >= new Date());
      if (accessCurrent) {
        const trainingPaths = getTrainingPaths(data.course_code);
        return Response.json(
          {
            error: "You already have current access to this course.",
            enrolmentUrl: "" + trainingPaths.academy + "/" + existing.id,
          },
          {
            status: 409,
          },
        );
      }
    }

    // -----------------------------------------------
    // LOAD USER ORGANISATION
    // -----------------------------------------------

    const { data: organizations, error: organizationsError } = await supabase
      .from("organizations")
      .select("id, name")
      .eq("owner_id", user.id)
      .order("created_at", {
        ascending: true,
      })
      .limit(1);
    if (organizationsError) {
      console.error("Unable to load organization:", organizationsError);
    }
    const organization = organizations?.[0] ?? null;

    // -----------------------------------------------
    // WEBSITE URL
    // -----------------------------------------------

    const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://www.rpgexcellence.com";

    // -----------------------------------------------
    // CREATE STRIPE CHECKOUT SESSION
    // -----------------------------------------------

    const shared = {
      customer_email: user.email ?? undefined,
      client_reference_id: user.id,
      success_url:
        "" + origin + "/portal/billing/success?session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "" + origin + "/en/pricing?checkout=cancelled",
      billing_address_collection: "auto",
    };
    const trainingPaths = trainingCourse
      ? getTrainingPaths(trainingCourse.course_code)
      : null;
    const publication = getPublication(publicationCode);
    const publicationDescription = purchaseType === "digital_publication" &&
      publicationCode === "ISO17025-2017-GUIDE" && await iso17025BundleIsReady()
      ? "Revision 2.1: 52-page handbook PDF, editable Excel practitioner toolkit and ten printable A3 workshop posters."
      : publication?.description;
    const session =
      purchaseType === "digital_publication"
        ? await stripe.checkout.sessions.create({
            ...shared,
            mode: "payment",
            ...(leadershipEdition ? { payment_intent_data: { metadata: leadershipPaymentMetadata(leadershipEdition, user.id) } } : {}),
            success_url:
              "" +
              origin +
              "/en/publications/" +
              publication.slug +
              "?session_id={CHECKOUT_SESSION_ID}",
            cancel_url:
              "" +
              origin +
              "/en/publications/" +
              publication.slug +
              "?checkout=cancelled",
            line_items: [
              {
                price_data: {
                  currency: "gbp",
                  unit_amount: publication.unitAmount,
                  product_data: {
                    name: publication.name,
                    description: publicationDescription,
                  },
                },
                quantity: 1,
              },
            ],
            metadata: {
              purchase_type: "digital_publication",
              publication_code: publicationCode,
              owner_id: user.id,
            },
          })
        : purchaseType === "training_course"
          ? await stripe.checkout.sessions.create({
              ...shared,
              mode: "payment",
              cancel_url:
                "" + origin + trainingPaths.publicCatalogue + "?checkout=cancelled",
              line_items: [
                {
                  price_data: {
                    currency: trainingCourse.currency,
                    unit_amount: trainingCourse.price_pence,
                    product_data: {
                      name: trainingCourse.title,
                      description: trainingCourse.description,
                    },
                  },
                  quantity: 1,
                },
              ],
              metadata: {
                purchase_type: "training_course",
                owner_id: user.id,
                learner_id: user.id,
                organization_id: organization?.id ?? "",
                course_id: trainingCourse.id,
                course_code: trainingCourse.course_code,
                course_product: trainingProduct,
              },
            })
          : purchaseType === "single_assessment"
            ? await stripe.checkout.sessions.create({
                ...shared,
                mode: "payment",
                line_items: [
                  {
                    price_data: {
                      currency: "gbp",
                      unit_amount: 12900,
                      product_data: {
                        name: "RPG Intelligence " + standard + " Assessment",
                        description:
                          "One assessment with 30-day completion access, 90-day linked corrective-action management and retained read-only records.",
                      },
                    },
                    quantity: 1,
                  },
                ],
                metadata: {
                  purchase_type: "single_assessment",
                  owner_id: user.id,
                  organization_id: organization?.id ?? "",
                  standard,
                },
              })
            : purchaseType === "standalone_soa"
              ? await stripe.checkout.sessions.create({
                  ...shared,
                  mode: "payment",
                  line_items: [
                    {
                      price_data: {
                        currency: "gbp",
                        unit_amount: 12900,
                        product_data: {
                          name: "RPG Intelligence ISO/IEC 27001 Statement of Applicability",
                          description:
                            "Standalone 93-control SoA workspace with ISO/IEC 27002-aligned guidance, controlled executive report and PDF.",
                        },
                      },
                      quantity: 1,
                    },
                  ],
                  metadata: {
                    purchase_type: "standalone_soa",
                    owner_id: user.id,
                    organization_id: organization?.id ?? "",
                    standard: "ISO/IEC 27001:2022",
                  },
                })
              : await stripe.checkout.sessions.create({
                  ...shared,
                  mode: "subscription",
                  line_items: [
                    {
                      price: priceId,
                      quantity: 1,
                    },
                  ],
                  metadata: {
                    purchase_type: "subscription",
                    owner_id: user.id,
                    plan,
                    price_id: priceId,
                    organization_id: organization?.id ?? "",
                  },
                  subscription_data: {
                    trial_period_days: 14,
                    metadata: {
                      owner_id: user.id,
                      plan,
                      price_id: priceId,
                      organization_id: organization?.id ?? "",
                    },
                  },
                  allow_promotion_codes: true,
                });
    if (!session.url) {
      return Response.json(
        {
          error: "Stripe did not return a checkout URL.",
        },
        {
          status: 500,
        },
      );
    }
    return Response.json({
      url: session.url,
    });
  } catch (error) {
    console.error("Stripe Checkout error:", error);
    return Response.json(
      {
        error: "Unable to create checkout session.",
      },
      {
        status: 500,
      },
    );
  }
}
