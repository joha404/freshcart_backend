import fs from "fs";
import Product from "../models/productModel.js";
import Variant from "../models/variantModel.js";
import Category from "../models/categoryModel.js";
import cloudinary from "../utils/cloudinary.js";

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Upload an array of multer files to Cloudinary and delete temp files.
 * Returns an array of secure URLs.
 */
async function uploadImages(files, folder = "products") {
  const results = await Promise.all(
    files.map((file) => cloudinary.uploader.upload(file.path, { folder })),
  );
  files.forEach((file) => {
    try {
      fs.unlinkSync(file.path);
    } catch (_) {
      // ignore missing temp file
    }
  });
  return results.map((r) => r.secure_url);
}

/**
 * Parse a JSON string safely; return `fallback` on failure.
 */
function safeParse(value, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

/**
 * Find or create a Category by name. Returns the category document.
 */
async function resolveCategory(name) {
  let category = await Category.findOne({ name });
  if (!category) category = await Category.create({ name });
  return category;
}

const productPopulate = [
  { path: "category", select: "name" },
  { path: "variants" },
];

function normalizeVariantPayload(variants = []) {
  return variants.map((variant) => {
    const color = variant?.attributes?.color ?? variant?.color;
    const size = variant?.attributes?.size ?? variant?.size;

    return {
      attributes: {
        color: color?.trim() || undefined,
        size: size?.trim() || undefined,
      },
      stock: variant?.stock !== undefined ? Number(variant.stock) : 0,
      images: Array.isArray(variant?.images)
        ? variant.images.filter(Boolean)
        : [],
      isActive:
        variant?.isActive !== undefined
          ? variant.isActive === true || variant.isActive === "true"
          : true,
    };
  });
}

async function attachVariantsToProduct(productId, variants = []) {
  await Variant.deleteMany({ product: productId });

  if (!variants.length) {
    await Product.findByIdAndUpdate(productId, { variants: [] });
    return [];
  }

  const createdVariants = await Variant.insertMany(
    variants.map((variant) => ({
      ...variant,
      product: productId,
    })),
  );

  await Product.findByIdAndUpdate(productId, {
    variants: createdVariants.map((variant) => variant._id),
  });

  return createdVariants;
}

async function getPopulatedProduct(productId) {
  return Product.findById(productId).populate(productPopulate);
}

// ─── Controllers ────────────────────────────────────────────────────────────

/**
 * POST /products
 *
 * Body fields (multipart/form-data):
 *   name, description, categoryName          – required
 *   price, oldPrice, discount                – product-level numbers
 *   features                                 – JSON string → string[]
 *   variants                                 – JSON string → Variant[]
 *
 * Files:
 *   images[]           – base product images  (req.files.images  or req.files)
 *
 * Supports two upload strategies depending on your multer config:
 *   • fields()  → req.files is an object keyed by field name
 *   • array()   → req.files is a flat array (all treated as base images)
 */
async function createProduct(req, res) {
  try {
    let {
      name,
      description,
      price,
      oldPrice,
      discount,
      categoryName,
      features,
      variants,
    } = req.body;

    // ── Validate required text fields ──────────────────────────────────────
    if (!name || !description || !categoryName) {
      return res
        .status(400)
        .json({ message: "name, description, and categoryName are required" });
    }

    // ── Parse JSON fields ──────────────────────────────────────────────────
    features = safeParse(features, []);
    if (!Array.isArray(features)) features = [];

    variants = safeParse(variants, []);
    if (!Array.isArray(variants)) variants = [];

    // ── Resolve price / variants logic ─────────────────────────────────────
    price = price ? parseFloat(price) : undefined;
    oldPrice = oldPrice ? parseFloat(oldPrice) : undefined;
    discount = discount ? parseFloat(discount) : undefined;

    if (price === undefined || isNaN(price) || price <= 0) {
      return res.status(400).json({
        message: "A valid product price is required",
      });
    }

    // ── Resolve category ───────────────────────────────────────────────────
    const category = await resolveCategory(categoryName);

    // ── Handle uploaded files ──────────────────────────────────────────────
    // Support both multer.fields() and multer.array() configurations.
    const filesObj = req.files || {};
    const isFieldsConfig = !Array.isArray(filesObj);

    // Base product images
    const baseFiles = isFieldsConfig ? filesObj.images || [] : filesObj;

    if (!baseFiles.length) {
      return res
        .status(400)
        .json({ message: "At least one base product image is required" });
    }

    const baseImages = await uploadImages(baseFiles);

    // ── Normalise variant fields ───────────────────────────────────────────
    variants = normalizeVariantPayload(variants);

    // ── Create product ─────────────────────────────────────────────────────
    const newProduct = await Product.create({
      name,
      description,
      price,
      oldPrice,
      discount,
      images: baseImages,
      features,
      category: category._id,
      variants: [],
    });

    try {
      await attachVariantsToProduct(newProduct._id, variants);
    } catch (variantError) {
      await Variant.deleteMany({ product: newProduct._id });
      await Product.findByIdAndDelete(newProduct._id);
      throw variantError;
    }

    const populatedProduct = await getPopulatedProduct(newProduct._id);

    return res.status(201).json({
      message: "Product created successfully",
      product: populatedProduct,
    });
  } catch (error) {
    console.error("Error creating product:", error);
    return res
      .status(500)
      .json({ message: "Error creating product", error: error.message });
  }
}

// ─── Get all products ────────────────────────────────────────────────────────

async function allProducts(req, res) {
  try {
    const products = await Product.find({ isActive: true }).populate(
      productPopulate,
    );
    return res.status(200).json(products);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error fetching products", error: error.message });
  }
}

// ─── Get single product ──────────────────────────────────────────────────────

async function singleProduct(req, res) {
  const { id } = req.params;
  try {
    const product = await Product.findById(id).populate(productPopulate);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res
      .status(200)
      .json({ message: "Product retrieved successfully", product });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error retrieving product", error: error.message });
  }
}

// ─── Get products by category ID ─────────────────────────────────────────────

async function getProductsByCategoryId(req, res) {
  const { id: category } = req.params;

  if (!category) {
    return res.status(400).json({ message: "Category ID is required" });
  }

  try {
    const products = await Product.find({ category, isActive: true }).populate(
      productPopulate,
    );
    return res.status(200).json(products);
  } catch (error) {
    console.error("Error retrieving products by category:", error);
    return res
      .status(500)
      .json({ message: "Error retrieving products", error: error.message });
  }
}

// ─── Update product ──────────────────────────────────────────────────────────

/**
 * PATCH /products/:id
 *
 * All fields are optional. Send only what you want to change.
 * For variants, send the FULL updated variants array — it replaces the existing variant documents.
 * For new base images, send files under the "images" field.
 */
async function updateProduct(req, res) {
  const { id } = req.params;

  try {
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const body = req.body;

    // ── Scalar fields ──────────────────────────────────────────────────────
    if (body.name !== undefined) product.name = body.name;
    if (body.description !== undefined) product.description = body.description;
    if (body.discount !== undefined) {
      product.discount = body.discount ? parseFloat(body.discount) : undefined;
    }
    if (body.isActive !== undefined)
      product.isActive = body.isActive === "true" || body.isActive === true;

    if (body.price !== undefined) {
      const p = parseFloat(body.price);
      if (isNaN(p) || p <= 0) {
        return res
          .status(400)
          .json({ message: "Price must be a valid positive number" });
      }
      product.price = p;
    }

    if (body.oldPrice !== undefined) {
      product.oldPrice = body.oldPrice ? parseFloat(body.oldPrice) : undefined;
    }

    // ── Features ───────────────────────────────────────────────────────────
    if (body.features !== undefined) {
      const parsed = safeParse(body.features, []);
      product.features = Array.isArray(parsed) ? parsed : [];
    }

    // ── Category ───────────────────────────────────────────────────────────
    if (body.categoryName) {
      const category = await resolveCategory(body.categoryName);
      product.category = category._id;
    }

    // ── Variants ───────────────────────────────────────────────────────────
    if (body.variants !== undefined) {
      let variants = safeParse(body.variants, []);
      if (!Array.isArray(variants)) variants = [];

      const createdVariants = await attachVariantsToProduct(
        product._id,
        normalizeVariantPayload(variants),
      );
      product.variants = createdVariants.map((variant) => variant._id);
    }

    // ── Base images ────────────────────────────────────────────────────────
    const filesObj = req.files || {};
    const isFieldsConfig = !Array.isArray(filesObj);
    const baseFiles = isFieldsConfig
      ? filesObj.images || []
      : Array.isArray(filesObj) && filesObj.length
        ? filesObj
        : [];

    if (baseFiles.length) {
      product.images = await uploadImages(baseFiles);
    }

    await product.save();
    const updatedProduct = await getPopulatedProduct(product._id);

    return res.status(200).json({
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Error updating product:", error);
    return res
      .status(500)
      .json({ message: "Error updating product", error: error.message });
  }
}

// ─── Delete product ──────────────────────────────────────────────────────────

async function deleteProduct(req, res) {
  const { id } = req.params;
  try {
    await Variant.deleteMany({ product: id });
    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error deleting product", error: error.message });
  }
}

// ─── Search products ─────────────────────────────────────────────────────────

async function searchProducts(req, res) {
  try {
    const { query } = req.query;
    if (!query) {
      return res
        .status(400)
        .json({ success: false, message: "Query parameter is required" });
    }

    const products = await Product.find({
      isActive: true,
      $or: [
        { name: { $regex: query, $options: "i" } },
        { description: { $regex: query, $options: "i" } },
      ],
    }).populate(productPopulate);

    if (!products.length) {
      return res
        .status(404)
        .json({ success: false, message: "No products found" });
    }

    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    console.error("Error during search:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
}

// ─── Export ──────────────────────────────────────────────────────────────────

export default {
  createProduct,
  allProducts,
  singleProduct,
  getProductsByCategoryId,
  updateProduct,
  deleteProduct,
  searchProducts,
};
