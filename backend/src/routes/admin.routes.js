const router = require("express").Router();
const ctrl = require("../controllers/admin.controller");
const { authenticate, authorize } = require("../middleware/auth.middleware");

router.use(authenticate, authorize("admin", "super_admin"));

router.get("/stats", ctrl.getDashboardStats);
router.get("/users", ctrl.getAllUsers);
router.patch("/users/:id/status", ctrl.updateUserStatus);
router.get("/loans/pending", ctrl.getPendingLoans);
router.patch("/loans/:id/approve", ctrl.approveLoan);

module.exports = router;
