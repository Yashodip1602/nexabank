const router = require("express").Router();
const ctrl = require("../controllers/loan.controller");
const { authenticate } = require("../middleware/auth.middleware");

router.use(authenticate);
router.get("/", ctrl.getLoans);
router.post("/apply", ctrl.applyForLoan);
router.get("/:id", ctrl.getLoan);
router.post("/:id/repay", ctrl.repayLoan);

module.exports = router;
