const bcrypt = require("bcrypt");
const {
  createUser,
  findUserByUsername,
} = require("../repositories/user.repository");

async function register(req, res, next) {
  const { username, password, displayName } = req.body ?? {};
  const cleanUsername = typeof username === "string" ? username.trim() : "";
  const cleanDisplayName =
    typeof displayName === "string" ? displayName.trim() : "";

  if (
    !cleanUsername ||
    [...cleanUsername].length > 50 ||
    !cleanDisplayName ||
    [...cleanDisplayName].length > 100 ||
    typeof password !== "string" ||
    !password.trim() ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      code: "INVALID_REQUEST",
      message:
        "Provide a username (1–50 characters), displayName (1–100 characters), and a nonblank password (up to 72 UTF-8 bytes).",
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      username: cleanUsername,
      passwordHash,
      displayName: cleanDisplayName,
    });

    return res.status(201).json({
      code: "SUCCESS",
      message: "Registration successful",
      data: user,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        code: "USERNAME_ALREADY_EXISTS",
        message: "Username already exists",
      });
    }

    return next(error);
  }
}

async function login(req, res, next) {
  const { username, password } = req.body ?? {};
  const cleanUsername = typeof username === "string" ? username.trim() : "";

  if (
    !cleanUsername ||
    [...cleanUsername].length > 50 ||
    typeof password !== "string" ||
    !password.trim() ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      code: "INVALID_REQUEST",
      message: "Provide a valid username and password",
    });
  }

  try {
    const user = await findUserByUsername(cleanUsername);

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        code: "INVALID_CREDENTIALS",
        message: "Invalid username or password",
      });
    }

    return res.status(200).json({
      code: "SUCCESS",
      message: "Login successful",
      data: {
        userId: user.userId,
        username: user.username,
        displayName: user.displayName,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login };
