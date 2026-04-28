import dotenv from "dotenv";
import DBConnect from "../config/db.js";
import Product from "../models/productModel.js";
import Variant from "../models/variantModel.js";

dotenv.config();

function normalizeLegacyVariant(variant) {
  const color = variant?.attributes?.color ?? variant?.color;
  const size = variant?.attributes?.size ?? variant?.size;

  return {
    attributes: {
      color: color?.trim() || undefined,
      size: size?.trim() || undefined,
    },
    stock: variant?.stock !== undefined ? Number(variant.stock) : 0,
    images: Array.isArray(variant?.images) ? variant.images.filter(Boolean) : [],
    isActive:
      variant?.isActive !== undefined
        ? variant.isActive === true || variant.isActive === "true"
        : true,
  };
}

async function migrateProductVariants() {
  await DBConnect();

  const legacyProducts = await Product.collection
    .find({
      "variants.0": { $exists: true },
      "variants.0.attributes": { $exists: true },
    })
    .toArray();

  if (!legacyProducts.length) {
    console.log("No legacy embedded variants found.");
    process.exit(0);
  }

  for (const product of legacyProducts) {
    const normalizedVariants = (product.variants || [])
      .map(normalizeLegacyVariant)
      .filter(
        (variant) => variant.attributes.color || variant.attributes.size,
      );

    await Variant.deleteMany({ product: product._id });

    const createdVariants = normalizedVariants.length
      ? await Variant.insertMany(
          normalizedVariants.map((variant) => ({
            ...variant,
            product: product._id,
          })),
        )
      : [];

    await Product.collection.updateOne(
      { _id: product._id },
      {
        $set: {
          variants: createdVariants.map((variant) => variant._id),
        },
      },
    );

    console.log(
      `Migrated product ${product._id} with ${createdVariants.length} variants.`,
    );
  }

  console.log("Variant migration completed successfully.");
  process.exit(0);
}

migrateProductVariants().catch((error) => {
  console.error("Variant migration failed:", error);
  process.exit(1);
});
