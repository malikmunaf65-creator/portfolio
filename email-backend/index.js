export default function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({
      success: true,
      service: "Munaf Malik Email Backend",
      status: "running"
    });
  }

  return res.status(405).json({
    success: false,
    message: "Method not allowed"
  });
}
