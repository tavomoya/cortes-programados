# Cortes Programados

App web instalable que muestra los cortes de luz programados que anuncian Edenorte, Edesur y Edeeste en la República Dominicana. Los datos vienen de [cortes-programados-api](https://github.com/tavomoya/cortes-programados-api).

- Cortes por día para los próximos 7 días, con los que están en curso primero
- Búsqueda por sector, provincia o circuito, sin importar acentos
- "Mis sectores": guarda tus zonas y ve su próximo corte al abrir la app
- El último programa consultado se puede leer sin internet

## Desarrollo

Necesita Node 22 y la API corriendo en el puerto 9000.

```sh
npm install
npm run dev     # http://localhost:5173
npm test
npm run build   # genera dist/
```

En producción, sirve `dist/` como sitio estático. Si la API está en otro dominio, indícalo al compilar: `VITE_API_URL=https://api.ejemplo.com npm run build`. El modo sin conexión y la instalación requieren HTTPS.
