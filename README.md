# AgriMarket — Plataforma de Productos Agrícolas Locales (MVP)

**Asignatura:** Análisis y Diseño de Sistemas  
**Institución:** Corporación Universitaria Iberoamericana — Facultad de Ingeniería  
**Docente:** Tatiana Lizbeth Cabrera  
**Autor:** Jhonatan Fernando Martínez  

## Descripción del Proyecto
**AgriMarket** es una plataforma web diseñada bajo principios de **Design Thinking**, **Scrum** y la norma **ISO/IEC/IEEE 29148:2018** para conectar directamente a pequeños productores agrícolas locales con consumidores interesados en adquirir alimentos frescos sin intermediarios.

## Estructura del Repositorio
```text
agrimarket-mvp/
├── index.html          # Estructura semántica HTML5 y módulos del MVP (WCAG 2.1 AA)
├── css/
│   └── styles.css      # Tokens de diseño UIKit (Figma) y layout responsive (CSS Grid/Flexbox)
├── js/
│   ├── config.js       # Credenciales públicas de Supabase (URL y clave anon)
│   ├── storage.js      # Persistencia híbrida (Supabase PostgreSQL + localStorage) y hash SHA-256 (RNF-06)
│   └── app.js          # Lógica funcional de los 5 módulos del MVP (RF-01 a RF-15)
├── data/
│   └── seed.json       # Catálogo inicial, perfil de productor y solicitudes de demostración
├── supabase_setup.sql  # Script SQL para crear la tabla y políticas RLS en Supabase
├── .gitignore
└── README.md
```

## Activar Base de Datos Permanente en la Nube (Supabase — Gratis)
1. Crea una cuenta gratuita en [supabase.com](https://supabase.com) y genera un **New Project**.
2. Abre **SQL Editor → New query**, pega el contenido de `supabase_setup.sql` y pulsa **Run**.
3. Ve a **Project Settings → API** (o *Data API / API Keys*), copia tu **Project URL** y tu clave pública **`anon` / `publishable`**.
4. Abre `js/config.js`, pega ambos valores en `url` y `anonKey`, y guarda el cambio en GitHub.
5. Al abrir el sitio en GitHub Pages, el pie de página confirmará: *«Base de datos en la nube (Supabase PostgreSQL) conectada»*. Todos los productos, usuarios y solicitudes de prueba quedarán almacenados permanentemente y visibles desde cualquier dispositivo.

> **Respaldo automático:** si `js/config.js` se deja vacío o no hay conexión, la aplicación funciona automáticamente con `localStorage` y `data/seed.json`.

## Despliegue en GitHub Pages
1. Sube el contenido de esta carpeta a la raíz de un repositorio público en GitHub (por ejemplo `agrimarket-mvp`).
2. Ve a **Settings → Pages → Source: Deploy from a branch (`main` / `/root`)** y guarda.
3. En 1 a 2 minutos tu MVP estará en línea en `https://<tu-usuario>.github.io/agrimarket-mvp/`.
