const express = require("express");
const nodemailer = require("nodemailer");
const cors = require("cors");
const dotenv = require("dotenv");
const { body, validationResult } = require("express-validator");
const rateLimit = require("express-rate-limit");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ✅ Allowed origins (your frontend + local dev)
const allowedOrigins = ["https://portfolio-swart-six-87.vercel.app"];

// ✅ CORS Configuration
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["POST", "GET"],
    credentials: false,
  })
);

// ✅ Body parser (modern)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Rate limiting to prevent spam
const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 5, // max 5 requests/IP per windowMs
  message: {
    success: false,
    message: "Too many form submissions. Please try again later.",
  },
});

// ✅ POST /send-form route
app.post(
  "/send-form",
  formLimiter,
  [
    body("name").notEmpty().trim().escape(),
    body("email").isEmail().normalizeEmail(),
    body("message").notEmpty().trim().escape(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, email, message } = req.body;
    console.log(`✅ Received:`, { name, email, message });

    // ✅ Nodemailer transporter setup
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // ✅ Email message
    const mailOptions = {
      from: `"${name}" <${process.env.SMTP_USER}>`, // secure sender
      replyTo: email, // so replies go to the user
      to: process.env.TO_EMAIL,
      subject: `PORTFOLIO: New Form Submission from ${name}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Message:</strong><br/>${message}</p>
      `,
    };

    // ✅ Send email
    try {
      await transporter.sendMail(mailOptions);
      res
        .status(200)
        .json({ success: true, message: "Email sent successfully" });
    } catch (error) {
      console.error("❌ Error sending email:", error);
      res.status(500).json({ success: false, message: "Email sending failed" });
    }
  }
);

// ✅ Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
