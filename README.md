# App-KatyDesigner
Katy Designer

Sitio web de Katy Designer y lugar donde se publican sus instaladores.

## Ver el sitio

Son archivos estáticos, sin compilación. Para abrirlo en `http://localhost:8000`:

```bash
python3 -m http.server
```

## Enlaces de descarga

`downloads.js` consulta los releases de este repositorio cada vez que se abre el sitio y elige, para cada
plataforma, el más reciente que incluya su instalador. No hay que editar el sitio al publicar una versión.

| Plataforma | Archivo que busca en el release |
|---|---|
| Windows | `KatyDesigner_<versión>_x64_Setup.exe` |
| Mac | `KatyDesigner_<versión>_arm64.pkg` |

- Sin un release con ese archivo, la plataforma aparece como «Próximamente».
- Los borradores y las versiones preliminares no cuentan.
- Una versión publicada solo para una plataforma no cambia el enlace de la otra.
- Si GitHub no responde, el botón queda sin enlace y el sitio pide volver a cargar la página en unos minutos.
- El navegador guarda la respuesta 5 minutos, así que una versión nueva puede tardar ese tiempo en verse.

## Tema claro y oscuro

El sitio sigue el tema del sistema. El interruptor de la cabecera (`theme.js`) elige el contrario y lo recuerda en
ese navegador; al regresar al tema del sistema, vuelve a seguirlo.
