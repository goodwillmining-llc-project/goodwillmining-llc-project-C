import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { WebSocketServer, WebSocket } from "ws";
import http from "http";
import nodemailer from "nodemailer";
import Stripe from "stripe";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });
  const PORT = 3000;

  const stripe = process.env.STRIPE_SECRET_KEY 
    ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-02-11.preview.v2" as any }) 
    : null;

  app.use(express.json());

  // WebSocket logic
  const clients = new Set<WebSocket>();

  wss.on("connection", (ws) => {
    clients.add(ws);
    console.log("New WebSocket client connected");

    // Send initial prices
    ws.send(JSON.stringify({
      gold: { price: 2150.45, change: 1.2, unit: "oz" },
      silver: { price: 24.85, change: -0.5, unit: "oz" },
      lithium: { price: 13500, change: 2.1, unit: "ton" },
      copper: { price: 8900.20, change: 0.8, unit: "ton" },
      platinum: { price: 920.15, change: -0.2, unit: "oz" }
    }));

    ws.on("close", () => {
      clients.delete(ws);
      console.log("WebSocket client disconnected");
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
      clients.delete(ws);
    });
  });

  // Simulate real-time price updates
  setInterval(() => {
    const prices = {
      gold: { price: 2150 + Math.random() * 10, change: (Math.random() * 2 - 1).toFixed(2), unit: "oz" },
      silver: { price: 24 + Math.random() * 2, change: (Math.random() * 2 - 1).toFixed(2), unit: "oz" },
      lithium: { price: 13500 + Math.random() * 100, change: (Math.random() * 2 - 1).toFixed(2), unit: "ton" },
      copper: { price: 8900 + Math.random() * 50, change: (Math.random() * 2 - 1).toFixed(2), unit: "ton" },
      platinum: { price: 920 + Math.random() * 5, change: (Math.random() * 2 - 1).toFixed(2), unit: "oz" }
    };

    const message = JSON.stringify(prices);
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }, 5000);

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Mocked Commodity Prices API (Ready for metals-api.com integration)
  app.get("/api/prices", (req, res) => {
    // In a real scenario, fetch from metals-api.com using process.env.METALS_API_KEY
    res.json({
      gold: { price: 2150.45, change: 1.2, unit: "oz" },
      silver: { price: 24.85, change: -0.5, unit: "oz" },
      lithium: { price: 13500, change: 2.1, unit: "ton" },
      copper: { price: 8900.20, change: 0.8, unit: "ton" },
      platinum: { price: 920.15, change: -0.2, unit: "oz" }
    });
  });

  // Email Notification Endpoint
  app.post("/api/notify", async (req, res) => {
    const { email, subject, message, type } = req.body;

    if (!email || !subject || !message) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    console.log(`[EMAIL NOTIFICATION] To: ${email}, Subject: ${subject}, Type: ${type}`);

    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.ethereal.email",
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER || "mock_user",
          pass: process.env.SMTP_PASS || "mock_pass",
        },
      });

      // We only attempt to send if real credentials are provided
      if (process.env.SMTP_USER && process.env.SMTP_USER !== "mock_user") {
        await transporter.sendMail({
          from: `"Goodwill Mining" <${process.env.SMTP_FROM || "notifications@goodwillmining.com"}>`,
          to: email,
          subject: subject,
          text: message,
          html: `<div style="font-family: serif; padding: 20px; background: #0a0a0a; color: white; border: 1px solid #D4AF37;">
                  <h1 style="color: #D4AF37; font-style: italic;">Goodwill Mining</h1>
                  <hr style="border: 0; border-top: 1px solid #D4AF37; margin: 20px 0;" />
                  <p style="font-size: 16px; line-height: 1.6;">${message}</p>
                  <p style="font-size: 10px; color: #555; margin-top: 40px; text-transform: uppercase; letter-spacing: 1px;">
                    This is an automated notification. Please do not reply to this email.
                  </p>
                </div>`,
        });
      } else {
        // Simulate delay for mock
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      res.json({ success: true, message: "Notification sent successfully" });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ error: "Failed to send notification" });
    }
  });

  // Stripe Checkout Session Endpoint
  app.post("/api/create-checkout-session", async (req, res) => {
    const { amount, userId, userEmail } = req.body;

    if (!stripe) {
      return res.status(500).json({ error: "Stripe is not configured" });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "Goodwill Mining - Account Deposit",
                description: `Deposit for account associated with ${userEmail}`,
              },
              unit_amount: Math.round(amount * 100), // Stripe expects amount in cents
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${req.headers.origin}/investor?stripe_success=true&session_id={CHECKOUT_SESSION_ID}&amount=${amount}`,
        cancel_url: `${req.headers.origin}/investor?stripe_cancel=true`,
        metadata: {
          userId,
          userEmail,
          amount: amount.toString(),
        },
      });

      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      console.error("Error creating Stripe checkout session:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
