
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ==========================================
// CONFIGURATION ANTI-SPAM
// ==========================================

const hits = new Map<string, number[]>();

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_HITS = 5;

function rateLimited(ip: string): boolean {
  const now = Date.now();

  const recent = (hits.get(ip) ?? []).filter(
    (time) => now - time < WINDOW_MS
  );

  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent);
    return true;
  }

  recent.push(now);
  hits.set(ip, recent);

  return false;
}

// ==========================================
// SÉCURISATION HTML
// ==========================================

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

// ==========================================
// VALIDATION EMAIL
// ==========================================

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanHeader(value: string): string {
  return value.replace(/[\r\n]/g, " ").trim();
}

// ==========================================
// API POST
// ==========================================

export async function POST(req: Request) {
  try {
    // 1. Vérification du type de contenu
    const contentType = req.headers.get("content-type") ?? "";

    if (!contentType.includes("application/json")) {
      return NextResponse.json(
        { error: "Format de requête invalide." },
        { status: 415 }
      );
    }

    // 2. Limitation des requêtes
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";

    if (rateLimited(ip)) {
      return NextResponse.json(
        { error: "Trop de messages. Réessayez dans quelques minutes." },
        { status: 429 }
      );
    }

    // 3. Récupération des données
    const body: unknown = await req.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Données invalides." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;

    // 4. Protection anti-bot
    if (typeof data.website === "string" && data.website.trim()) {
      return NextResponse.json({ ok: true });
    }

    // 5. Nettoyage des données
    const name = String(data.name ?? "").trim();
    const email = String(data.email ?? "").trim();
    const subject =
      String(data.subject ?? "").trim() ||
      "Nouveau message depuis le portfolio";

    const message = String(data.message ?? "").trim();

    // 6. Validation
    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        { error: "Veuillez saisir un nom valide." },
        { status: 400 }
      );
    }

    if (
      !EMAIL_RE.test(email) ||
      email.length > 200
    ) {
      return NextResponse.json(
        { error: "Veuillez saisir une adresse email valide." },
        { status: 400 }
      );
    }

    if (subject.length > 150) {
      return NextResponse.json(
        { error: "Le sujet est trop long." },
        { status: 400 }
      );
    }

    if (message.length < 10 || message.length > 5000) {
      return NextResponse.json(
        { error: "Le message doit contenir entre 10 et 5000 caractères." },
        { status: 400 }
      );
    }

    // ======================================
    // 7. CONFIGURATION SMTP GMAIL
    // ======================================

    const {
      SMTP_HOST,
      SMTP_PORT,
      SMTP_USER,
      SMTP_PASS,
      CONTACT_TO_EMAIL,
    } = process.env;

    const missingVariables = [
      ["SMTP_HOST", SMTP_HOST],
      ["SMTP_PORT", SMTP_PORT],
      ["SMTP_USER", SMTP_USER],
      ["SMTP_PASS", SMTP_PASS],
      ["CONTACT_TO_EMAIL", CONTACT_TO_EMAIL],
    ]
      .filter(([, value]) => !value?.trim())
      .map(([key]) => key);

    if (missingVariables.length > 0) {
      console.error(
        "Variables SMTP manquantes :",
        missingVariables.join(", ")
      );

      return NextResponse.json(
        { error: "Service d'envoi non configuré. Vérifiez les paramètres du serveur." },
        { status: 500 }
      );
    }

    const port = Number(SMTP_PORT);

    if (![465, 587].includes(port)) {
      return NextResponse.json(
        { error: "Configuration du port SMTP invalide." },
        { status: 500 }
      );
    }

    // ======================================
    // 8. CRÉATION DU TRANSPORTEUR
    // ======================================

    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });

    // ======================================
    // 9. ENVOI DU MESSAGE
    // ======================================

    await transporter.sendMail({
      from: `"Portfolio" <${SMTP_USER}>`,
      to: CONTACT_TO_EMAIL,
      replyTo: {
        name: cleanHeader(name),
        address: email,
      },
      subject: `[Portfolio] ${cleanHeader(subject)}`,

      text: `
Nouveau message reçu depuis ton portfolio.

Nom : ${name}
Email : ${email}
Sujet : ${subject}

Message :
${message}
      `,

      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;color:#222;">
          <h2 style="color:#2563eb;">Nouveau message depuis ton portfolio</h2>

          <hr />

          <p><strong>Nom :</strong> ${escapeHtml(name)}</p>

          <p><strong>Email :</strong> ${escapeHtml(email)}</p>

          <p><strong>Sujet :</strong> ${escapeHtml(subject)}</p>

          <div style="background:#f4f4f4;padding:15px;border-radius:8px;">
            <strong>Message :</strong>
            <p style="white-space:pre-wrap;">${escapeHtml(message)}</p>
          </div>

          <hr />

          <p style="font-size:12px;color:#777;">
            Message envoyé depuis le formulaire de contact de ton portfolio.
          </p>
        </div>
      `,
    });

    // ======================================
    // 10. RÉPONSE DE SUCCÈS
    // ======================================

    return NextResponse.json(
      {
        ok: true,
        message: "Message envoyé avec succès.",
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur API Contact :", error);

    return NextResponse.json(
      {
        error: "Échec de l'envoi du message. Veuillez réessayer plus tard.",
      },
      { status: 500 }
    );
  }
}
