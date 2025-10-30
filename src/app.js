// Cargar módulos
const express = require("express");
const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const mysql = require("mysql2/promise");

// Crear servidor
const app = express();

// Configuración
const PORT = process.env.PORT || 6666;
app.set("views", "./views");
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "../public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Función para importar JSON a MySQL
async function importarJSON() {
  try {
    // Leer JSON
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/pastisseria.json"), "utf8"));

    // Conectar a MySQL
    const connection = await mysql.createConnection({
      host: "localhost",
      user: "magda",
      password: "magda",
      database: "Umm-Maya"
    });

    console.log("Conectado a la base de datos correctamente.");


    // Insertar registros
    for (const item of data) {
      try {
        await connection.execute(
          `INSERT INTO sweets (menu_name_cat, name_cat, descripcio_cat, menu_name_esp, name_esp, descripcio_esp, preu, img)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.menu_name_cat,
            item.name_cat,
            item.descripcio_cat,
            item.menu_name_esp,
            item.name_esp,
            item.descripcio_esp,
            item.preu,
            item.img
          ]
        );
        console.log(`Insertado: ${item.name_cat}`);
      } catch (err) {
        console.error(`Error al insertar ${item.name_cat}:`, err.message);
      }
    }

    console.log("Importación completa.");
    await connection.end();

  } catch (err) {
    console.error("Error al importar JSON:", err.message);
  }
}

// Ejecutar la importación al iniciar
importarJSON();

// Cargar JSON en memoria para el menú
let productes = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/pastisseria.json"), "utf8"));

// Función para crear menú
function crearMenu(json, lang = "cat") {
  let tipusProductes = [];
  let menu = "<ul>";

  if (lang === "cat") {
    json.forEach((producte) => {
      if (!tipusProductes.includes(producte.menu_name_cat)) tipusProductes.push(producte.menu_name_cat);
    });
  } else {
    json.forEach((producte) => {
      if (!tipusProductes.includes(producte.menu_name_esp)) tipusProductes.push(producte.menu_name_esp);
    });
  }

  tipusProductes.forEach((tipus) => {
    menu += `<li><a href="/${tipus.toLocaleLowerCase()}">${tipus}</a></li>`;
  });
  menu += "</ul>";
  return menu;
}

const menu = crearMenu(productes);

// Rutas
app.get("/", (req, res) => {
  const menu = crearMenu(productes, "cat");
  res.render("index", { title: "Umm...!", menu, productes, lang: "CAT" });
});

app.get("/esp", (req, res) => {
  const menu = crearMenu(productes, "esp");
  res.render("inicio", { title: "Umm...!", menu, productes });
});

app.get("/admin", (req, res) => {
  res.render("admin", { title: "Gestió", menu, productes });
});

app.post("/insert", (req, res) => {
  const body = req.body;
  body.id = crypto.randomUUID();
  productes.push(body);
  fs.writeFileSync(path.join(__dirname, "../data/pastisseria.json"), JSON.stringify(productes, null, 2));
  res.redirect("/admin");
});

// 404
app.use((req, res) => {
  res.render("404", { title: "Error 404", menu });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor arrancado en http://localhost:${PORT}`);
});
