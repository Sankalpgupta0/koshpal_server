import Session from "../models/sessions.model.js";
import Employee from "../models/employee.model.js";

// Create a new session and link it to Employee.bookedSessions
const createSession = async (req, res) => {
  try {
    const { employeeId, cfoId, date, day, slot, notes } = req.body;
    
    if (!employeeId || !cfoId || !date) {
      return res.status(400).json({
        success: false,
        message: "employeeId, cfoId and date are required"
      });
    }

    const session = await Session.create({
      employee: employeeId,
      cfo: cfoId,
      date: new Date(date),
      day: day || "",
      slot: slot || "",
      notes: notes || "",
    });

    // push into employee.bookedSessions
    await Employee.findByIdAndUpdate(employeeId, {
      $addToSet: { bookedSessions: session._id },
    });

    return res.status(201).json({
      success: true,
      message: "Session created",
      data: session
    });
  } catch (error) {
    console.error("Error creating session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create session",
      error: error.message
    });
  }
};

// Get sessions with optional filters
const getSessions = async (req, res) => {
  try {
    const pageNum = Number(req.query.page || 1);
    const limitNum = Number(req.query.limit || 10);
    const skip = (pageNum - 1) * limitNum;

    const { employeeId, cfoId, status } = req.query;
    const filter = {};
    if (employeeId) filter.employee = employeeId;
    if (cfoId) filter.cfo = cfoId;
    if (status) filter.status = status;

    const sessions = await Session.find(filter)
      .populate("employee", "-password")
      .populate("cfo", "-password")
      .skip(skip)
      .limit(limitNum)
      .lean();
      
    const total = await Session.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: sessions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error("Error getting sessions:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch sessions",
      error: error.message
    });
  }
};

// Get single session
const getSessionById = async (req, res) => {
  try {
    const { id } = req.params;
    const session = await Session.findById(id)
      .populate("employee", "-password")
      .populate("cfo", "-password");
      
    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found"
      });
    }
    
    return res.status(200).json({
      success: true,
      data: session
    });
  } catch (error) {
    console.error("Error getting session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch session",
      error: error.message
    });
  }
};

// Update a session
const updateSession = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, day, slot, status, notes } = req.body;

    const session = await Session.findById(id);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found"
      });
    }

    if (typeof date !== "undefined") session.date = new Date(date);
    if (typeof day !== "undefined") session.day = day;
    if (typeof slot !== "undefined") session.slot = slot;
    if (typeof status !== "undefined") session.status = status;
    if (typeof notes !== "undefined") session.notes = notes;

    await session.save();
    
    return res.status(200).json({
      success: true,
      message: "Session updated",
      data: session
    });
  } catch (error) {
    console.error("Error updating session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update session",
      error: error.message
    });
  }
};

// Delete a session and unlink from employee
const deleteSession = async (req, res) => {
  try {
    const { id } = req.params;
    const session = await Session.findByIdAndDelete(id);
    
    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found"
      });
    }

    await Employee.findByIdAndUpdate(session.employee, {
      $pull: { bookedSessions: session._id },
    });

    return res.status(200).json({
      success: true,
      message: "Session deleted"
    });
  } catch (error) {
    console.error("Error deleting session:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete session",
      error: error.message
    });
  }
};

export {
  createSession,
  getSessions,
  getSessionById,
  updateSession,
  deleteSession,
};
