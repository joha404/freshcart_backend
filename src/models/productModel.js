import mongoose from "mongoose";

/**
 * Product Schema
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    oldPrice: {
      type: Number,
    },

    discount: {
      type: Number,
    },

    // default images
    images: [
      {
        type: String,
        required: true,
      },
    ],

    features: [{ type: String }],

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "category",
      required: true,
    },

    variants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "variant",
        },
      ],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

const Product = mongoose.model("product", productSchema);

export default Product;
