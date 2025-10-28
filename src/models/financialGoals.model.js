import { model, Schema } from "mongoose";

const financialGoalsSchema = new Schema(
	{
		employeeId:{
			type: Schema.Types.ObjectId,
			ref: "Employee",
			required: true,
		},
		financialGoals:[
			{
				goalName: {
					type: String,
					required: true,
				},
				icon:{
					type: String,
					required: true,
				},
				goalAmount: {
					type: Number,
					required: true,
				},
				saving:{
					type: Number,
					default: 0,
				},
				goalDate: {
					type: Date,
					required: true,
				},

			}
		]
		
	},
	{
		timestamps: true,
	},
);

const FinancialGoals = model("FinancialGoals", financialGoalsSchema);

export default FinancialGoals;
