var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// src/_generated-validate.mjs
var generated_validate_default = validate10;
var schema11 = { "$schema": "http://json-schema.org/draft-07/schema#", "type": "object", "required": ["title", "servings", "ingredients", "steps"], "additionalProperties": false, "properties": { "title": { "type": "string", "minLength": 1, "maxLength": 200 }, "servings": { "type": "integer", "minimum": 1, "maximum": 100 }, "prep_minutes": { "type": ["integer", "null"], "minimum": 0, "maximum": 1440 }, "cook_minutes": { "type": ["integer", "null"], "minimum": 0, "maximum": 1440 }, "difficulty": { "type": "string", "enum": ["easy", "medium", "hard"] }, "ingredients": { "type": "array", "minItems": 1, "maxItems": 60, "items": { "type": "object", "required": ["item", "quantity", "unit"], "additionalProperties": false, "properties": { "item": { "type": "string", "minLength": 1, "maxLength": 120 }, "quantity": { "type": ["number", "null"], "minimum": 0 }, "unit": { "type": "string", "enum": ["g", "kg", "ml", "l", "tsp", "tbsp", "cup", "piece", "pinch", "clove", "slice", "none"] }, "notes": { "type": ["string", "null"], "maxLength": 200 } } } }, "steps": { "type": "array", "minItems": 1, "maxItems": 40, "items": { "type": "object", "required": ["n", "instruction"], "additionalProperties": false, "properties": { "n": { "type": "integer", "minimum": 1, "maximum": 40 }, "instruction": { "type": "string", "minLength": 1, "maxLength": 1e3 }, "minutes": { "type": ["integer", "null"], "minimum": 0, "maximum": 1440 } } } } } };
var func2 = require_ucs2length().default;
function validate10(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
  let vErrors = null;
  let errors = 0;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.title === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.servings === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "servings" }, message: "must have required property 'servings'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.ingredients === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "ingredients" }, message: "must have required property 'ingredients'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    if (data.steps === void 0) {
      const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "steps" }, message: "must have required property 'steps'" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "title" || key0 === "servings" || key0 === "prep_minutes" || key0 === "cook_minutes" || key0 === "difficulty" || key0 === "ingredients" || key0 === "steps")) {
        const err4 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.title !== void 0) {
      let data0 = data.title;
      if (typeof data0 === "string") {
        if (func2(data0) > 200) {
          const err5 = { instancePath: instancePath + "/title", schemaPath: "#/properties/title/maxLength", keyword: "maxLength", params: { limit: 200 }, message: "must NOT have more than 200 characters" };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
        if (func2(data0) < 1) {
          const err6 = { instancePath: instancePath + "/title", schemaPath: "#/properties/title/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          if (vErrors === null) {
            vErrors = [err6];
          } else {
            vErrors.push(err6);
          }
          errors++;
        }
      } else {
        const err7 = { instancePath: instancePath + "/title", schemaPath: "#/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    if (data.servings !== void 0) {
      let data1 = data.servings;
      if (!(typeof data1 == "number" && (!(data1 % 1) && !isNaN(data1)))) {
        const err8 = { instancePath: instancePath + "/servings", schemaPath: "#/properties/servings/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      }
      if (typeof data1 == "number") {
        if (data1 > 100 || isNaN(data1)) {
          const err9 = { instancePath: instancePath + "/servings", schemaPath: "#/properties/servings/maximum", keyword: "maximum", params: { comparison: "<=", limit: 100 }, message: "must be <= 100" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
        if (data1 < 1 || isNaN(data1)) {
          const err10 = { instancePath: instancePath + "/servings", schemaPath: "#/properties/servings/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err10];
          } else {
            vErrors.push(err10);
          }
          errors++;
        }
      }
    }
    if (data.prep_minutes !== void 0) {
      let data2 = data.prep_minutes;
      if (!(typeof data2 == "number" && (!(data2 % 1) && !isNaN(data2))) && data2 !== null) {
        const err11 = { instancePath: instancePath + "/prep_minutes", schemaPath: "#/properties/prep_minutes/type", keyword: "type", params: { type: schema11.properties.prep_minutes.type }, message: "must be integer,null" };
        if (vErrors === null) {
          vErrors = [err11];
        } else {
          vErrors.push(err11);
        }
        errors++;
      }
      if (typeof data2 == "number") {
        if (data2 > 1440 || isNaN(data2)) {
          const err12 = { instancePath: instancePath + "/prep_minutes", schemaPath: "#/properties/prep_minutes/maximum", keyword: "maximum", params: { comparison: "<=", limit: 1440 }, message: "must be <= 1440" };
          if (vErrors === null) {
            vErrors = [err12];
          } else {
            vErrors.push(err12);
          }
          errors++;
        }
        if (data2 < 0 || isNaN(data2)) {
          const err13 = { instancePath: instancePath + "/prep_minutes", schemaPath: "#/properties/prep_minutes/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err13];
          } else {
            vErrors.push(err13);
          }
          errors++;
        }
      }
    }
    if (data.cook_minutes !== void 0) {
      let data3 = data.cook_minutes;
      if (!(typeof data3 == "number" && (!(data3 % 1) && !isNaN(data3))) && data3 !== null) {
        const err14 = { instancePath: instancePath + "/cook_minutes", schemaPath: "#/properties/cook_minutes/type", keyword: "type", params: { type: schema11.properties.cook_minutes.type }, message: "must be integer,null" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
      if (typeof data3 == "number") {
        if (data3 > 1440 || isNaN(data3)) {
          const err15 = { instancePath: instancePath + "/cook_minutes", schemaPath: "#/properties/cook_minutes/maximum", keyword: "maximum", params: { comparison: "<=", limit: 1440 }, message: "must be <= 1440" };
          if (vErrors === null) {
            vErrors = [err15];
          } else {
            vErrors.push(err15);
          }
          errors++;
        }
        if (data3 < 0 || isNaN(data3)) {
          const err16 = { instancePath: instancePath + "/cook_minutes", schemaPath: "#/properties/cook_minutes/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err16];
          } else {
            vErrors.push(err16);
          }
          errors++;
        }
      }
    }
    if (data.difficulty !== void 0) {
      let data4 = data.difficulty;
      if (typeof data4 !== "string") {
        const err17 = { instancePath: instancePath + "/difficulty", schemaPath: "#/properties/difficulty/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err17];
        } else {
          vErrors.push(err17);
        }
        errors++;
      }
      if (!(data4 === "easy" || data4 === "medium" || data4 === "hard")) {
        const err18 = { instancePath: instancePath + "/difficulty", schemaPath: "#/properties/difficulty/enum", keyword: "enum", params: { allowedValues: schema11.properties.difficulty.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
    }
    if (data.ingredients !== void 0) {
      let data5 = data.ingredients;
      if (Array.isArray(data5)) {
        if (data5.length > 60) {
          const err19 = { instancePath: instancePath + "/ingredients", schemaPath: "#/properties/ingredients/maxItems", keyword: "maxItems", params: { limit: 60 }, message: "must NOT have more than 60 items" };
          if (vErrors === null) {
            vErrors = [err19];
          } else {
            vErrors.push(err19);
          }
          errors++;
        }
        if (data5.length < 1) {
          const err20 = { instancePath: instancePath + "/ingredients", schemaPath: "#/properties/ingredients/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err20];
          } else {
            vErrors.push(err20);
          }
          errors++;
        }
        const len0 = data5.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data6 = data5[i0];
          if (data6 && typeof data6 == "object" && !Array.isArray(data6)) {
            if (data6.item === void 0) {
              const err21 = { instancePath: instancePath + "/ingredients/" + i0, schemaPath: "#/properties/ingredients/items/required", keyword: "required", params: { missingProperty: "item" }, message: "must have required property 'item'" };
              if (vErrors === null) {
                vErrors = [err21];
              } else {
                vErrors.push(err21);
              }
              errors++;
            }
            if (data6.quantity === void 0) {
              const err22 = { instancePath: instancePath + "/ingredients/" + i0, schemaPath: "#/properties/ingredients/items/required", keyword: "required", params: { missingProperty: "quantity" }, message: "must have required property 'quantity'" };
              if (vErrors === null) {
                vErrors = [err22];
              } else {
                vErrors.push(err22);
              }
              errors++;
            }
            if (data6.unit === void 0) {
              const err23 = { instancePath: instancePath + "/ingredients/" + i0, schemaPath: "#/properties/ingredients/items/required", keyword: "required", params: { missingProperty: "unit" }, message: "must have required property 'unit'" };
              if (vErrors === null) {
                vErrors = [err23];
              } else {
                vErrors.push(err23);
              }
              errors++;
            }
            for (const key1 in data6) {
              if (!(key1 === "item" || key1 === "quantity" || key1 === "unit" || key1 === "notes")) {
                const err24 = { instancePath: instancePath + "/ingredients/" + i0, schemaPath: "#/properties/ingredients/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err24];
                } else {
                  vErrors.push(err24);
                }
                errors++;
              }
            }
            if (data6.item !== void 0) {
              let data7 = data6.item;
              if (typeof data7 === "string") {
                if (func2(data7) > 120) {
                  const err25 = { instancePath: instancePath + "/ingredients/" + i0 + "/item", schemaPath: "#/properties/ingredients/items/properties/item/maxLength", keyword: "maxLength", params: { limit: 120 }, message: "must NOT have more than 120 characters" };
                  if (vErrors === null) {
                    vErrors = [err25];
                  } else {
                    vErrors.push(err25);
                  }
                  errors++;
                }
                if (func2(data7) < 1) {
                  const err26 = { instancePath: instancePath + "/ingredients/" + i0 + "/item", schemaPath: "#/properties/ingredients/items/properties/item/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  if (vErrors === null) {
                    vErrors = [err26];
                  } else {
                    vErrors.push(err26);
                  }
                  errors++;
                }
              } else {
                const err27 = { instancePath: instancePath + "/ingredients/" + i0 + "/item", schemaPath: "#/properties/ingredients/items/properties/item/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err27];
                } else {
                  vErrors.push(err27);
                }
                errors++;
              }
            }
            if (data6.quantity !== void 0) {
              let data8 = data6.quantity;
              if (!(typeof data8 == "number") && data8 !== null) {
                const err28 = { instancePath: instancePath + "/ingredients/" + i0 + "/quantity", schemaPath: "#/properties/ingredients/items/properties/quantity/type", keyword: "type", params: { type: schema11.properties.ingredients.items.properties.quantity.type }, message: "must be number,null" };
                if (vErrors === null) {
                  vErrors = [err28];
                } else {
                  vErrors.push(err28);
                }
                errors++;
              }
              if (typeof data8 == "number") {
                if (data8 < 0 || isNaN(data8)) {
                  const err29 = { instancePath: instancePath + "/ingredients/" + i0 + "/quantity", schemaPath: "#/properties/ingredients/items/properties/quantity/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
                  if (vErrors === null) {
                    vErrors = [err29];
                  } else {
                    vErrors.push(err29);
                  }
                  errors++;
                }
              }
            }
            if (data6.unit !== void 0) {
              let data9 = data6.unit;
              if (typeof data9 !== "string") {
                const err30 = { instancePath: instancePath + "/ingredients/" + i0 + "/unit", schemaPath: "#/properties/ingredients/items/properties/unit/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err30];
                } else {
                  vErrors.push(err30);
                }
                errors++;
              }
              if (!(data9 === "g" || data9 === "kg" || data9 === "ml" || data9 === "l" || data9 === "tsp" || data9 === "tbsp" || data9 === "cup" || data9 === "piece" || data9 === "pinch" || data9 === "clove" || data9 === "slice" || data9 === "none")) {
                const err31 = { instancePath: instancePath + "/ingredients/" + i0 + "/unit", schemaPath: "#/properties/ingredients/items/properties/unit/enum", keyword: "enum", params: { allowedValues: schema11.properties.ingredients.items.properties.unit.enum }, message: "must be equal to one of the allowed values" };
                if (vErrors === null) {
                  vErrors = [err31];
                } else {
                  vErrors.push(err31);
                }
                errors++;
              }
            }
            if (data6.notes !== void 0) {
              let data10 = data6.notes;
              if (typeof data10 !== "string" && data10 !== null) {
                const err32 = { instancePath: instancePath + "/ingredients/" + i0 + "/notes", schemaPath: "#/properties/ingredients/items/properties/notes/type", keyword: "type", params: { type: schema11.properties.ingredients.items.properties.notes.type }, message: "must be string,null" };
                if (vErrors === null) {
                  vErrors = [err32];
                } else {
                  vErrors.push(err32);
                }
                errors++;
              }
              if (typeof data10 === "string") {
                if (func2(data10) > 200) {
                  const err33 = { instancePath: instancePath + "/ingredients/" + i0 + "/notes", schemaPath: "#/properties/ingredients/items/properties/notes/maxLength", keyword: "maxLength", params: { limit: 200 }, message: "must NOT have more than 200 characters" };
                  if (vErrors === null) {
                    vErrors = [err33];
                  } else {
                    vErrors.push(err33);
                  }
                  errors++;
                }
              }
            }
          } else {
            const err34 = { instancePath: instancePath + "/ingredients/" + i0, schemaPath: "#/properties/ingredients/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err34];
            } else {
              vErrors.push(err34);
            }
            errors++;
          }
        }
      } else {
        const err35 = { instancePath: instancePath + "/ingredients", schemaPath: "#/properties/ingredients/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err35];
        } else {
          vErrors.push(err35);
        }
        errors++;
      }
    }
    if (data.steps !== void 0) {
      let data11 = data.steps;
      if (Array.isArray(data11)) {
        if (data11.length > 40) {
          const err36 = { instancePath: instancePath + "/steps", schemaPath: "#/properties/steps/maxItems", keyword: "maxItems", params: { limit: 40 }, message: "must NOT have more than 40 items" };
          if (vErrors === null) {
            vErrors = [err36];
          } else {
            vErrors.push(err36);
          }
          errors++;
        }
        if (data11.length < 1) {
          const err37 = { instancePath: instancePath + "/steps", schemaPath: "#/properties/steps/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err37];
          } else {
            vErrors.push(err37);
          }
          errors++;
        }
        const len1 = data11.length;
        for (let i1 = 0; i1 < len1; i1++) {
          let data12 = data11[i1];
          if (data12 && typeof data12 == "object" && !Array.isArray(data12)) {
            if (data12.n === void 0) {
              const err38 = { instancePath: instancePath + "/steps/" + i1, schemaPath: "#/properties/steps/items/required", keyword: "required", params: { missingProperty: "n" }, message: "must have required property 'n'" };
              if (vErrors === null) {
                vErrors = [err38];
              } else {
                vErrors.push(err38);
              }
              errors++;
            }
            if (data12.instruction === void 0) {
              const err39 = { instancePath: instancePath + "/steps/" + i1, schemaPath: "#/properties/steps/items/required", keyword: "required", params: { missingProperty: "instruction" }, message: "must have required property 'instruction'" };
              if (vErrors === null) {
                vErrors = [err39];
              } else {
                vErrors.push(err39);
              }
              errors++;
            }
            for (const key2 in data12) {
              if (!(key2 === "n" || key2 === "instruction" || key2 === "minutes")) {
                const err40 = { instancePath: instancePath + "/steps/" + i1, schemaPath: "#/properties/steps/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err40];
                } else {
                  vErrors.push(err40);
                }
                errors++;
              }
            }
            if (data12.n !== void 0) {
              let data13 = data12.n;
              if (!(typeof data13 == "number" && (!(data13 % 1) && !isNaN(data13)))) {
                const err41 = { instancePath: instancePath + "/steps/" + i1 + "/n", schemaPath: "#/properties/steps/items/properties/n/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                if (vErrors === null) {
                  vErrors = [err41];
                } else {
                  vErrors.push(err41);
                }
                errors++;
              }
              if (typeof data13 == "number") {
                if (data13 > 40 || isNaN(data13)) {
                  const err42 = { instancePath: instancePath + "/steps/" + i1 + "/n", schemaPath: "#/properties/steps/items/properties/n/maximum", keyword: "maximum", params: { comparison: "<=", limit: 40 }, message: "must be <= 40" };
                  if (vErrors === null) {
                    vErrors = [err42];
                  } else {
                    vErrors.push(err42);
                  }
                  errors++;
                }
                if (data13 < 1 || isNaN(data13)) {
                  const err43 = { instancePath: instancePath + "/steps/" + i1 + "/n", schemaPath: "#/properties/steps/items/properties/n/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
                  if (vErrors === null) {
                    vErrors = [err43];
                  } else {
                    vErrors.push(err43);
                  }
                  errors++;
                }
              }
            }
            if (data12.instruction !== void 0) {
              let data14 = data12.instruction;
              if (typeof data14 === "string") {
                if (func2(data14) > 1e3) {
                  const err44 = { instancePath: instancePath + "/steps/" + i1 + "/instruction", schemaPath: "#/properties/steps/items/properties/instruction/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" };
                  if (vErrors === null) {
                    vErrors = [err44];
                  } else {
                    vErrors.push(err44);
                  }
                  errors++;
                }
                if (func2(data14) < 1) {
                  const err45 = { instancePath: instancePath + "/steps/" + i1 + "/instruction", schemaPath: "#/properties/steps/items/properties/instruction/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  if (vErrors === null) {
                    vErrors = [err45];
                  } else {
                    vErrors.push(err45);
                  }
                  errors++;
                }
              } else {
                const err46 = { instancePath: instancePath + "/steps/" + i1 + "/instruction", schemaPath: "#/properties/steps/items/properties/instruction/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err46];
                } else {
                  vErrors.push(err46);
                }
                errors++;
              }
            }
            if (data12.minutes !== void 0) {
              let data15 = data12.minutes;
              if (!(typeof data15 == "number" && (!(data15 % 1) && !isNaN(data15))) && data15 !== null) {
                const err47 = { instancePath: instancePath + "/steps/" + i1 + "/minutes", schemaPath: "#/properties/steps/items/properties/minutes/type", keyword: "type", params: { type: schema11.properties.steps.items.properties.minutes.type }, message: "must be integer,null" };
                if (vErrors === null) {
                  vErrors = [err47];
                } else {
                  vErrors.push(err47);
                }
                errors++;
              }
              if (typeof data15 == "number") {
                if (data15 > 1440 || isNaN(data15)) {
                  const err48 = { instancePath: instancePath + "/steps/" + i1 + "/minutes", schemaPath: "#/properties/steps/items/properties/minutes/maximum", keyword: "maximum", params: { comparison: "<=", limit: 1440 }, message: "must be <= 1440" };
                  if (vErrors === null) {
                    vErrors = [err48];
                  } else {
                    vErrors.push(err48);
                  }
                  errors++;
                }
                if (data15 < 0 || isNaN(data15)) {
                  const err49 = { instancePath: instancePath + "/steps/" + i1 + "/minutes", schemaPath: "#/properties/steps/items/properties/minutes/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
                  if (vErrors === null) {
                    vErrors = [err49];
                  } else {
                    vErrors.push(err49);
                  }
                  errors++;
                }
              }
            }
          } else {
            const err50 = { instancePath: instancePath + "/steps/" + i1, schemaPath: "#/properties/steps/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err50];
            } else {
              vErrors.push(err50);
            }
            errors++;
          }
        }
      } else {
        const err51 = { instancePath: instancePath + "/steps", schemaPath: "#/properties/steps/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err51];
        } else {
          vErrors.push(err51);
        }
        errors++;
      }
    }
  } else {
    const err52 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err52];
    } else {
      vErrors.push(err52);
    }
    errors++;
  }
  validate10.errors = vErrors;
  return errors === 0;
}

// src/validator-entry.js
function validateRecipe(value) {
  const ok = generated_validate_default(value);
  return {
    ok,
    errors: ok ? [] : (generated_validate_default.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`)
  };
}
export {
  validateRecipe
};
