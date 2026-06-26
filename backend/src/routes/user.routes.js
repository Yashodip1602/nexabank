const router = require("express").Router();
const { authenticate, authorize } = require("../middleware/auth.middleware");
const { query } = require("../config/database");

router.use(authenticate);

router.get("/profile", async (req, res) => {
  const result = await query(
    "SELECT id, email, first_name, last_name, phone, role, created_at FROM users WHERE id=$1",
    [req.user.id]
  );
  res.json(result.rows[0]);
});

router.put("/profile", async (req, res) => {
  const { firstName, lastName, phone } = req.body;
  await query(
    "UPDATE users SET first_name=$1, last_name=$2, phone=$3 WHERE id=$4",
    [firstName, lastName, phone, req.user.id]
  );
  res.json({ message: "Profile updated" });
});

module.exports = router;
