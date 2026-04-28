import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "product",
      required: true,
      index: true,
    },

    attributes: {
      color: { type: String, trim: true },
      size: { type: String, trim: true },
    },

    stock: {
      type: Number,
      default: 0,
      min: 0,
    },

    images: [{ type: String }],

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

variantSchema.pre("validate", function (next) {
  if (!this.attributes?.color && !this.attributes?.size) {
    return next(new Error("Variant must have at least color or size"));
  }
  next();
});

const Variant = mongoose.model("variant", variantSchema);

export default Variant;
