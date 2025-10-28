import FinancialGoals from "../models/financialGoals.model.js";
import mongoose from "mongoose";

// Create financial goals for an employee
const createFinancialGoals = async (req, res) => {
  try {
    const { employeeId, financialGoals } = req.body;

    // Validation
    if (!employeeId) {
      return res.status(400).json({ error: "employeeId is required" });
    }

    if (!financialGoals || !Array.isArray(financialGoals) || financialGoals.length === 0) {
      return res.status(400).json({ error: "financialGoals array is required and must not be empty" });
    }

    // Validate each goal
    for (const goal of financialGoals) {
      if (!goal.goalName || !goal.icon || !goal.goalAmount || !goal.goalDate) {
        return res.status(400).json({ 
          error: "Each goal must have goalName, icon, goalAmount, and goalDate" 
        });
      }
    }

    // Check if financial goals already exist for this employee
    const existingGoals = await FinancialGoals.findOne({ employeeId });
    if (existingGoals) {
      return res.status(400).json({ 
        error: "Financial goals already exist for this employee. Use update endpoint instead." 
      });
    }

    // Create new financial goals
    const newFinancialGoals = new FinancialGoals({
      employeeId,
      financialGoals,
    });

    await newFinancialGoals.save();

    return res.status(201).json({
      message: "Financial goals created successfully",
      data: newFinancialGoals,
    });
  } catch (error) {
    console.error("Error creating financial goals:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Get financial goals by employee ID
const getFinancialGoalsByEmployeeId = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ error: "employeeId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ error: "Invalid employeeId format" });
    }

    const financialGoals = await FinancialGoals.findOne({ employeeId }).populate("employeeId");

    if (!financialGoals) {
      return res.status(404).json({ error: "Financial goals not found for this employee" });
    }

    return res.status(200).json(financialGoals);
  } catch (error) {
    console.error("Error fetching financial goals:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Update financial goals
const updateFinancialGoals = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { financialGoals } = req.body;

    if (!employeeId) {
      return res.status(400).json({ error: "employeeId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ error: "Invalid employeeId format" });
    }

    if (!financialGoals || !Array.isArray(financialGoals)) {
      return res.status(400).json({ error: "financialGoals array is required" });
    }

    // Validate each goal
    for (const goal of financialGoals) {
      if (!goal.goalName || !goal.icon || !goal.goalAmount || !goal.goalDate) {
        return res.status(400).json({ 
          error: "Each goal must have goalName, icon, goalAmount, and goalDate" 
        });
      }
    }

    const updatedGoals = await FinancialGoals.findOneAndUpdate(
      { employeeId },
      { financialGoals },
      { new: true, runValidators: true }
    );

    if (!updatedGoals) {
      return res.status(404).json({ error: "Financial goals not found for this employee" });
    }

    return res.status(200).json({
      message: "Financial goals updated successfully",
      data: updatedGoals,
    });
  } catch (error) {
    console.error("Error updating financial goals:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Add a single goal to existing financial goals
const addGoal = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { goalName, icon, goalAmount, goalDate, saving } = req.body;

    if (!employeeId) {
      return res.status(400).json({ error: "employeeId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ error: "Invalid employeeId format" });
    }

    if (!goalName || !icon || !goalAmount || !goalDate) {
      return res.status(400).json({ 
        error: "goalName, icon, goalAmount, and goalDate are required" 
      });
    }

    const financialGoals = await FinancialGoals.findOne({ employeeId });

    if (!financialGoals) {
      return res.status(404).json({ error: "Financial goals not found for this employee" });
    }

    const newGoal = {
      goalName,
      icon,
      goalAmount,
      goalDate,
      saving: saving || 0,
    };

    financialGoals.financialGoals.push(newGoal);
    await financialGoals.save();

    return res.status(200).json({
      message: "Goal added successfully",
      data: financialGoals,
    });
  } catch (error) {
    console.error("Error adding goal:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Update a specific goal
const updateGoal = async (req, res) => {
  try {
    const { employeeId, goalId } = req.params;
    const updates = req.body;

    if (!employeeId || !goalId) {
      return res.status(400).json({ error: "employeeId and goalId are required" });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ error: "Invalid employeeId format" });
    }

    const financialGoals = await FinancialGoals.findOne({ employeeId });

    if (!financialGoals) {
      return res.status(404).json({ error: "Financial goals not found for this employee" });
    }

    const goal = financialGoals.financialGoals.id(goalId);

    if (!goal) {
      return res.status(404).json({ error: "Goal not found" });
    }

    // Update goal fields
    if (updates.goalName) goal.goalName = updates.goalName;
    if (updates.icon) goal.icon = updates.icon;
    if (updates.goalAmount !== undefined) goal.goalAmount = updates.goalAmount;
    if (updates.saving !== undefined) goal.saving = updates.saving;
    if (updates.goalDate) goal.goalDate = updates.goalDate;

    await financialGoals.save();

    return res.status(200).json({
      message: "Goal updated successfully",
      data: financialGoals,
    });
  } catch (error) {
    console.error("Error updating goal:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Delete a specific goal
const deleteGoal = async (req, res) => {
  try {
    const { employeeId, goalId } = req.params;

    if (!employeeId || !goalId) {
      return res.status(400).json({ error: "employeeId and goalId are required" });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ error: "Invalid employeeId format" });
    }

    const financialGoals = await FinancialGoals.findOne({ employeeId });

    if (!financialGoals) {
      return res.status(404).json({ error: "Financial goals not found for this employee" });
    }

    const goal = financialGoals.financialGoals.id(goalId);

    if (!goal) {
      return res.status(404).json({ error: "Goal not found" });
    }

    goal.deleteOne();
    await financialGoals.save();

    return res.status(200).json({
      message: "Goal deleted successfully",
      data: financialGoals,
    });
  } catch (error) {
    console.error("Error deleting goal:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Delete all financial goals for an employee
const deleteFinancialGoals = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ error: "employeeId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ error: "Invalid employeeId format" });
    }

    const result = await FinancialGoals.findOneAndDelete({ employeeId });

    if (!result) {
      return res.status(404).json({ error: "Financial goals not found for this employee" });
    }

    return res.status(200).json({ message: "Financial goals deleted successfully" });
  } catch (error) {
    console.error("Error deleting financial goals:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export {
  createFinancialGoals,
  getFinancialGoalsByEmployeeId,
  updateFinancialGoals,
  addGoal,
  updateGoal,
  deleteGoal,
  deleteFinancialGoals,
};
