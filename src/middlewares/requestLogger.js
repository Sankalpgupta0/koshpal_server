// Utility function for logging request steps
const logRequestStep = (req, step, details = {}) => {
  const timestamp = new Date().toISOString();
  console.log(
    `[${timestamp}] ${req.method} ${req.originalUrl} | Step: ${step}`,
  );
  if (Object.keys(details).length > 0) {
    console.log("Details:", JSON.stringify(details, null, 2));
  }
  console.log("-".repeat(80));
};

// Comprehensive logging middleware
const requestLogger = async (req, res, next) => {
  const startTime = Date.now();

  console.log("\n🔄 Starting request logger middleware...");

  // Attach logging helper
  req.logStep = (step, details) => logRequestStep(req, step, details);

  // Basic request info
  const baseRequest = {
    method: req.method,
    url: req.originalUrl,
    query: req.query,
    body: req.body,
    ip: req.ip || req.connection?.remoteAddress,
    userAgent: req.get("User-Agent"),
    timestamp: new Date().toISOString(),
    requestSize: JSON.stringify(req.body || {}).length,
  };

  req.logStep("Request Started", baseRequest);

  // Extract user info
  let userInfo = {};
  try {
    console.log("👤 Extracting user information...");
    if (req.user) {
      userInfo = {
        userType: req.user.userType || req.userType || "UNKNOWN",
        userId: req.user._id || null,
        userEmail: req.user.email || null,
        companyId: req.user.companyId || null,
        companyName: req.user.companyName || null,
        tokenSource: req.headers.authorization
          ? "Authorization Header"
          : req.cookies?.token || req.cookies?.authToken
            ? "Cookie"
            : "None",
      };
    } else {
      userInfo.userType = req.userType || "ANONYMOUS";
      if (req.headers.authorization) {
        userInfo.tokenSource = "Authorization Header (Invalid/Expired)";
      } else if (req.cookies?.token || req.cookies?.authToken) {
        userInfo.tokenSource = "Cookie (Invalid/Expired)";
      } else {
        userInfo.tokenSource = "None";
      }
    }

    // Login or company context
    if (req.body.email || req.query.email) {
      userInfo.userEmail = req.body.email || req.query.email;
      if (!req.user) userInfo.userType = "LOGIN_ATTEMPT";
    }

    if (req.body.companyId || req.query.companyId || req.body.companyName) {
      userInfo.companyId = req.body.companyId || req.query.companyId;
      userInfo.companyName = req.body.companyName || null;
    }
  } catch (error) {
    console.error("Error extracting user info:", error.message);
  }

  // Merge request data
  const requestLog = { ...baseRequest, user: userInfo };

  // Log request
  console.log("=== REQUEST LOG ===");
  console.log(JSON.stringify(requestLog, null, 2));
  console.log("==================");

  // Wrap res.json to log response details
  const originalJson = res.json;
  res.json = function (data) {
    const endTime = Date.now();
    const duration = endTime - startTime;

    const responseInfo = {
      timestamp: new Date().toISOString(),
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      responseSize: JSON.stringify(data || {}).length,
      success: res.statusCode >= 200 && res.statusCode < 300,
    };

    const fullLog = {
      request: requestLog,
      response: responseInfo,
    };

    console.log("=== RESPONSE LOG ===");
    console.log(JSON.stringify(fullLog, null, 2));
    console.log("===================");

    return originalJson.call(this, data);
  };

  // Track response finish (useful for non-JSON responses)
  res.on("finish", () => {
    const duration = Date.now() - startTime;
    req.logStep("Request Completed", {
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      contentLength: res.get("Content-Length") || 0,
    });
  });

  next();
};

export default requestLogger;
