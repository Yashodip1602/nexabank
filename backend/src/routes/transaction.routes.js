const router = require("express").Router();
const ctrl = require("../controllers/transaction.controller");
const { authenticate } = require("../middleware/auth.middleware");

router.use(authenticate);
router.get("/", ctrl.getTransactions);
router.get("/:id", ctrl.getTransaction);
router.post("/transfer", ctrl.transfer);

module.exports = router;
