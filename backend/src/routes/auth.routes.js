// auth.routes.js
const router = require("express").Router();
const ctrl = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { body } = require("express-validator");
const { validate } = require("../middleware/validate.middleware");

router.post("/register", [
  body("firstName").trim().notEmpty(),
  body("lastName").trim().notEmpty(),
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 8 }),
  body("phone").notEmpty(),
  validate,
], ctrl.register);

router.post("/login", [
  body("email").isEmail().normalizeEmail(),
  body("password").notEmpty(),
  validate,
], ctrl.login);

router.post("/logout", authenticate, ctrl.logout);
router.post("/refresh", ctrl.refreshToken);
router.get("/me", authenticate, ctrl.getMe);

module.exports = router;
