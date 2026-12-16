# Visual Finisher for ComfyUI v3.21 · Notas de la versión

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Idioma principal · Español</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="../ja/RELEASE_NOTES.md">日本語</a> · <a href="../zh/RELEASE_NOTES.md">简体中文</a><br><a href="../zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="../fr/RELEASE_NOTES.md">Français</a> · <a href="RELEASE_NOTES.md"><strong>Español</strong></a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="../pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="../tr/RELEASE_NOTES.md">Türkçe</a> · <a href="../it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[Guía de uso](README.md) · [Descarga · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Primera publicación 2026-12-03 · Última revisión 2026-12-16 (KST)

> **v3.21 · Patch 1** — «Guardar como» ahora conserva la extensión original de la imagen al cambiar el nombre. Si guardaste un PNG como `02`, pulsa F2 en Windows y cambia el nombre a `02.png`.

Elige una imagen guardada, aplica solo las correcciones que necesites y compara el resultado con el original. Puedes editar prompts, generar imágenes y posprocesarlas junto a la vista previa.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Descargar el vídeo en alta calidad](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

El vídeo y las capturas de pantalla muestran la versión de desarrollo **v3.15.11**, anterior a las pruebas finales y a la depuración. Todas las funciones que se muestran y su implementación son idénticas a las de la versión **v3.21**.

![Visual Finisher · Galería](../images/01_hero.webp)

*Los ajustes varían entre las capturas. Tras la instalación, el panel muestra v3.21.*

## Novedades de v3.21

### Restaurar imágenes · Galería

Recupera hasta **20 000 imágenes guardadas** en la galería de ComfyUI. Elige una para ampliarla o retocarla y conserva el original. Esta extensión gratuita y de código abierto permite recuperar archivos PNG, JPEG y WebP sin un punto de control ni extensiones de galería adicionales.

Abre un flujo con un nodo **Save Image** o **Preview Image**. Pulsa **Visual Finisher** en la barra de herramientas y elige la salida. Revisa <strong>Carpeta de origen</strong>, pon un valor de 1 a 3 en <strong>Imágenes a restaurar</strong> para la primera prueba y pulsa <strong>Restaurar imágenes</strong>. De forma predeterminada se buscan imágenes en `ComfyUI/output`. Se muestran hasta 20 por página, empezando por las modificadas más recientemente.

Cada ejecución crea una subcarpeta en la carpeta de resultados elegida. Para comparar tras reiniciar, guarda originales y resultados fuera de la carpeta temporal y activa <strong>Recuperar historial al reiniciar</strong>. El nodo de salida determina dónde se guarda la generación normal.

### ✦ Iniciar posprocesamiento

<strong>Hires automático</strong> incluye Hires fix a la escala actual solo en esta ejecución, aunque esté desmarcado. <strong>Personalizado</strong> ejecuta las etapas marcadas. Las dos opciones conservan tus ajustes. Usa <strong>Cancelar posprocesamiento</strong> si ComfyUI permite cancelar trabajos individuales.

Cada ampliación parte del archivo seleccionado. A 2×, las dimensiones pasan de **1360 × 768 a 2720 × 1536 y luego a 5440 × 3072**. Vuelve a elegir el original para comparar. El cálculo considera el tamaño del lote y la memoria de vídeo disponible. Reduce la resolución, el factor de escala o el tamaño del lote si hace falta.

![Cancelar posprocesamiento · Vista previa de ADetailer](../images/05_postprocess_progress.webp)

### Muestreador · Programador

El muestreador y el programador se aplican tanto a la generación base como a Hires fix, incluso si Hires fix está desactivado. Ajusta los ocho detalladores por separado en el lienzo. Los valores iniciales en todos los casos son Euler a (euler_ancestral) y Karras (karras).

El ZIP incluye un flujo Advanced. Los modelos se proporcionan por separado. FreeU V2 de base y los dos interruptores disponibles de Dynamic Prompts empiezan activados. Hires fix, Refiner y FreeU V2 de posprocesamiento empiezan desactivados.

| Ajuste | Valor inicial |
| --- | --- |
| Resolución | 1360 × 768 (85:48) |
| Pasos / CFG | 47 / 7 |
| Semilla aleatoria | Activado |
| Número de lotes / Tamaño del lote | 1 / 1 |
| Muestreador / Programador | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | Desactivado · Escala 2× · Pasos de alta resolución 10 · Reducción de ruido 0.10 |
| ADetailer | 1–4 Activado · 5–8 Desactivado · Tamaño guía 1024 / Tamaño máximo 1024 |

### Editar prompts · Archivos de estilos

Edita los prompts positivo y negativo en paralelo. Al modificar un prompt estándar en el lienzo de Advanced, se desactiva el texto dinámico solo en ese lado. Los seis ejemplos se actualizan por separado de tus archivos. Si cancelas la selección de archivo, el editor permanece abierto.

Superdeportivo 00 - Original · Superdeportivo 01 - Renderizado 3D · Superdeportivo 02 - Acuarela · Superdeportivo 03 - Óleo · Superdeportivo 04 - Anime · Superdeportivo 05 - Ciberpunk

### Detallador · Vista en directo

Las ocho ranuras de corrección actúan por orden. Con todos los modelos instalados, las ranuras 1 a 4 están activas y las 5 a 8 desactivadas con prompts vacíos. El contador indica cuántas están activas. Comprueba la máscara y el resultado para confirmar la detección.

La vista previa se limpia al cambiar de ranura. Si hay varias activas y no se identifica el origen de un fotograma, aparece un aviso y el trabajo continúa. El lado mayor de la vista previa puede llegar a 4096 px sin afectar al tamaño guardado.

En una ruta compatible, elige <strong>Marca para conectar</strong>. El panel muestra los componentes que faltan y las alternativas instaladas. Las omisiones automáticas se desactivan al instalar las dependencias. Las manuales se mantienen. En el lienzo, **Ctrl+Z** deshace la conexión y **Ctrl+Y** la rehace.

### Manual de uso · Memo · Language

Las ventanas de <strong>Manual de uso</strong>, **Memo** y avisos se pueden mover y redimensionar. Las paradas normales aparecen en la barra de estado. Los errores repetidos se agrupan. El globo blanco y **Language** se mantienen en todos los idiomas.

El primer selector sincroniza 11 idiomas con ComfyUI. El ucraniano cambia solo el panel. Al seleccionar un idioma principal se reanuda la sincronización. El navegador recuerda la elección. Los textos sin traducir aparecen en inglés.

### Ajustes de generación · ComfyUI

<strong>■ Detener ejecución actual</strong> detiene una ejecución. <strong>■ Detener todo el lote</strong> también cancela las restantes del lote. El recuento distingue ejecuciones completadas, canceladas, fallidas y sin enviar, incluso cuando terminan durante la cancelación.

El modo aleatorio elige una semilla nueva al empezar y al reactivarlo. El posprocesamiento repetido puede reutilizar el texto coincidente de Dynamic Prompts del PNG incluso con una marca `NaN`. El original se conserva. Los modelos activos y las salidas se comprueban antes del envío.

Al volver a la cuadrícula en Nodes 2.0 se borra la selección anterior. Abre una imagen y espera a que se cargue antes de usar **Original** o <strong>Procesar imagen seleccionada</strong>. Se comprueba otra vez el archivo antes de enviar la tarea.

## Instalación · Actualización

Guarda los flujos y resultados temporales que quieras conservar. Cierra ComfyUI. Descarga `Visual_Finisher_v3.21_Patch1.zip` desde [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) y extrae la carpeta `Visual-Finisher` completa en `ComfyUI/custom_nodes`. Comprueba que existe el archivo indicado debajo. Reinicia ComfyUI y pulsa **Ctrl+F5** en el navegador.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

Haz una copia de tus ejemplos editados y cierra ComfyUI. Sustituye los archivos en la misma carpeta, incluida `i18n`. Mantén una sola instalación. Mueve la antigua carpeta `ComfyUI-Restore-Studio` fuera de `ComfyUI/custom_nodes`. Tras reiniciar, pulsa **Ctrl+F5** y abre [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) en una pestaña nueva para ver los ajustes iniciales. Prueba los flujos antiguos en copias.

En una copia de un flujo antiguo compatible, usa <strong>Configurar ocho ranuras</strong> o <strong>Añadir 5–8</strong>. Para cambiar solo el tamaño de guía, edita ese campo en cada pestaña y pulsa <strong>Aplicar</strong>. <strong>Predeterminados</strong> restablece también otros campos. La conversión de nodos anteriores depende de ComfyUI.

---

Guía técnica · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Historial de desarrollo (EN / 한국어)](../reference/history.md)

[Guía de uso](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
