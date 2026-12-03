import { createServer } from "http";
import { Server } from "socket.io";

const PORT = 3003;

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const notificationsNamespace = io.of("/notifications");

// Track connected admins
const connectedAdmins = new Map<string, Set<string>>(); // adminId -> Set<socketId>

notificationsNamespace.on("connection", (socket) => {
  console.log(`[NotificationService] Client connected: ${socket.id}`);

  // Admin joins their notification room
  socket.on("join-room", (adminId: string) => {
    socket.join(`admin:${adminId}`);
    socket.join("admins:broadcast");
    socket.data.adminId = adminId;

    if (!connectedAdmins.has(adminId)) {
      connectedAdmins.set(adminId, new Set());
    }
    connectedAdmins.get(adminId)!.add(socket.id);

    console.log(`[NotificationService] Admin ${adminId} joined their room (socket: ${socket.id})`);
    socket.emit("room-joined", { adminId, socketId: socket.id });
  });

  // Handle notification event from client
  socket.on("notification", (data: { type: string; title: string; message: string; link?: string; adminId?: string }) => {
    const notification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: data.type || "system",
      title: data.title,
      message: data.message,
      link: data.link || null,
      adminId: data.adminId || null,
      createdAt: new Date().toISOString(),
    };

    if (data.adminId) {
      // Send to specific admin
      notificationsNamespace.to(`admin:${data.adminId}`).emit("notification", notification);
      console.log(`[NotificationService] Sent notification to admin:${data.adminId}`);
    } else {
      // Broadcast to all admins
      notificationsNamespace.to("admins:broadcast").emit("notification", notification);
      console.log(`[NotificationService] Broadcast notification to all admins`);
    }
  });

  socket.on("disconnect", () => {
    const adminId = socket.data.adminId;
    if (adminId && connectedAdmins.has(adminId)) {
      connectedAdmins.get(adminId)!.delete(socket.id);
      if (connectedAdmins.get(adminId)!.size === 0) {
        connectedAdmins.delete(adminId);
      }
    }
    console.log(`[NotificationService] Client disconnected: ${socket.id}`);
  });
});

// HTTP POST endpoint for sending notifications from API routes
httpServer.on("request", async (req, res) => {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || "/", `http://localhost:${PORT}`);

  // Health check endpoint
  if (url.pathname === "/api/health" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: "ok",
        service: "notification-service",
        port: PORT,
        connectedAdmins: connectedAdmins.size,
        totalSockets: notificationsNamespace.sockets.size,
        uptime: process.uptime(),
      })
    );
    return;
  }

  // Notify endpoint
  if (url.pathname === "/api/notify" && req.method === "POST") {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    req.on("end", () => {
      const body = Buffer.concat(chunks).toString();

      try {
        const data = JSON.parse(body);
        const { type, title, message, link, adminId } = data;

        if (!title || !message) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "title and message are required" }));
          return;
        }

        const notification = {
          id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          type: type || "system",
          title,
          message,
          link: link || null,
          adminId: adminId || null,
          createdAt: new Date().toISOString(),
        };

        if (adminId) {
          notificationsNamespace.to(`admin:${adminId}`).emit("notification", notification);
        } else {
          notificationsNamespace.to("admins:broadcast").emit("notification", notification);
        }

        console.log(`[NotificationService] API notification sent: ${title} (to: ${adminId || "all"})`);

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: true, notification }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid JSON body" }));
      }
    });
    return;
  }

  // 404 for other routes
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

httpServer.listen(PORT, () => {
  console.log(`[NotificationService] Running on port ${PORT}`);
  console.log(`[NotificationService] Socket.IO namespace: /notifications`);
  console.log(`[NotificationService] Health check: http://localhost:${PORT}/api/health`);
  console.log(`[NotificationService] Notify endpoint: http://localhost:${PORT}/api/notify`);
});
