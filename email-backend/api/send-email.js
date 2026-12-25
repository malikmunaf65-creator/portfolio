
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ success: false, error: "Missing fields" });
  }

  try {
    // Email to YOU
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: "malikmunaf65@gmail.com",
      subject: `📩 New Lead from ${name}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><b>Name:</b> ${name}</p>
        <p><b>Email:</b> ${email}</p>
        <p><b>Message:</b><br/>${message}</p>
      `,
    });

    // Auto-reply to user
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Thanks for contacting Munaf Malik 👋",
      html: `
        <div style="background:#f6f9fc;padding:30px;font-family:Arial,sans-serif">
          <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.08)">
            <div style="background:linear-gradient(135deg,#6366f1,#0ea5e9);padding:28px;color:white">
              <h2 style="margin:0">Munaf Malik</h2>
              <p style="margin:6px 0 0;font-size:14px;opacity:0.9">AI Engineer & Full-Stack Developer</p>
            </div>
            <div style="padding:28px;color:#111827;font-size:15px;line-height:1.6">
              <h3 style="margin-top:0">Hi ${name} 👋</h3>
              <p>Thanks for reaching out through my website. I've successfully received your message.</p>
              <p>I personally review every inquiry and will get back to you within <strong>24 hours</strong>.</p>
              <div style="background:#f1f5f9;padding:18px;border-radius:10px;margin:22px 0">
                <strong>What I help clients with:</strong>
                <ul style="margin:10px 0 0;padding-left:18px">
                  <li>Premium business websites</li>
                  <li>AI-powered automations</li>
                  <li>Chatbots & SaaS platforms</li>
                  <li>Custom full-stack systems</li>
                </ul>
              </div>
              <p>If your request is urgent, you can simply reply to this email.</p>
              <p style="margin-top:32px">Warm regards,<br/><strong>Munaf Malik</strong><br/><a href="https://munafmalik.pages.dev" style="color:#6366f1;text-decoration:none">munafmalik.pages.dev</a></p>
            </div>
            <div style="background:#f8fafc;padding:14px;text-align:center;font-size:12px;color:#6b7280">
              © ${new Date().getFullYear()} Munaf Malik – All rights reserved
            </div>
          </div>
        </div>
      `,
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Email error:", error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
}
