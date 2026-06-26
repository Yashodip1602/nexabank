const router = require("express").Router();
const ctrl = require("../controllers/account.controller");
const { authenticate } = require("../middleware/auth.middleware");

router.use(authenticate);

router.get("/", ctrl.getAccounts);
router.post("/", ctrl.createAccount);
router.get("/:id", ctrl.getAccount);
router.get("/:id/balance", ctrl.getBalance);
router.post("/:id/deposit", ctrl.deposit);
router.post("/:id/withdraw", ctrl.withdraw);

module.exports = router;
