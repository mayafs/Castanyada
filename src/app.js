// Cargar los módulos
const express = require("express");
const path = require("node:path");
const mysql2 = require("mysql2");
const methodOverride = require("method-override");
const crypto = require("node:crypto");

const app = express();

// ----------------- CONFIGURACIÓN DEL SERVIDOR -----------------
process.loadEnvFile(); // carga variables de entorno si existen
PORT = process.env.PORT || 3000;

app.set("views", "./views");
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "../public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));

// ----------------- CONFIGURACIÓN DE MYSQL -----------------
const connection = mysql2.createConnection({
  host: "localhost",
  port: 3306,
  user: "magda",
  password: "magda",
  database: "umm-maya"
});

// ----------------- FUNCIONES -----------------

// Generar menú según idioma
function crearMenu(productos, lang) {
  let tipusProductes = [];
  let menu = "<ul>";

  if (lang.toUpperCase() === "CAT") {
    productos.forEach(p => {
      if (!tipusProductes.includes(p.menu_name_cat)) tipusProductes.push(p.menu_name_cat);
    });
  } else {
    productos.forEach(p => {
      if (!tipusProductes.includes(p.menu_name_esp)) tipusProductes.push(p.menu_name_esp);
    });
  }

  tipusProductes.forEach(tipus => {
    menu += `<li><a href="/${tipus.toLowerCase()}">${tipus}</a></li>`;
  });

  menu += "</ul>";
  return menu;
}

// Obtener productos (promesa)
function seleccionarProductos() {
  return new Promise((resolve, reject) => {
    connection.execute("SELECT * FROM sweets", (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

// ----------------- RUTAS -----------------

// Página principal en catalán
app.get("/", async (req, res) => {
  try {
    const productos = await seleccionarProductos();
    const menu = crearMenu(productos, "CAT");
    res.render("index", { title: "Umm...!", menu, productes: productos, lang: "CAT" });
  } catch (err) {
    res.send(err.message);
  }
});

// Página en español
app.get("/esp", async (req, res) => {
  try {
    const productos = await seleccionarProductos();
    const menu = crearMenu(productos, "ESP");
    res.render("inicio", { title: "Umm...!", menu, productes: productos, lang: "ESP" });
  } catch (err) {
    res.send(err.message);
  }
});

// Página de administración con formulario
app.get("/admin", async (req, res) => {
  try {
    const productos = await seleccionarProductos();
    const menu = crearMenu(productos, "CAT");
    res.render("admin", { title: "Administración", menu, productes: productos, lang: "CAT" });
  } catch (err) {
    res.send(err.message);
  }
});

// Insertar nuevo producto desde formulario
app.post("/insert", (req, res) => {
  const body = req.body;

  const query = `
    INSERT INTO sweets
    (menu_name_cat, name_cat, descripcio_cat, menu_name_esp, name_esp, descripcio_esp, preu, img)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const values = [
    body.menu_name_cat,
    body.name_cat,
    body.descripcio_cat,
    body.menu_name_esp,
    body.name_esp,
    body.descripcio_esp,
    body.preu,
    body.img
  ];

  connection.execute(query, values, async (err, result) => {
    if (err) {
      console.error("Error al insertar producto:", err);
      return res.send("Error al insertar el producto en la base de datos");
    }

    try {
      const productos = await seleccionarProductos();
      const menu = crearMenu(productos, "CAT");
      res.render("admin", { title: "Administración", menu, productes: productos, lang: "CAT" });
    } catch (err2) {
      res.send("Producto insertado, pero error al cargar el menú");
    }
  });
});

// ----------------- 404 -----------------
app.use(async (req, res) => {
  try {
    const productos = await seleccionarProductos();
    const menu = crearMenu(productos, "CAT");
    res.status(404).render("404", { title: "Error 404", menu });
  } catch (err) {
    res.status(404).send("Página no encontrada");
  }
});

// ----------------- SERVIDOR -----------------
app.listen(PORT, () => {
  console.log(`Servidor arrancado en http://localhost:${PORT}`);
});
