# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Idioma principal · Español</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="../ja/README.md">日本語</a> · <a href="../zh/README.md">简体中文</a><br><a href="../zh-TW/README.md">繁體中文</a> · <a href="../fr/README.md">Français</a> · <a href="README.md"><strong>Español</strong></a> · <a href="../ru/README.md">Русский</a><br><a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../it/README.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## Aviso · Próxima versión

Publicado el 1 de enero de 2027

| Apartado | Detalles |
| --- | --- |
| Progreso | Más del 90 % de las funciones completadas |
| Trabajo pendiente | Funciones adicionales de uso práctico, pruebas básicas |
| Publicación prevista | En un plazo de 5 días a partir del 1 de enero de 2027 |
| Condiciones de uso | Gratuito y de código abierto (AGPL-3.0) |
| Novedades | [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) de este repositorio · Nuevas publicaciones del [perfil de Reddit FOR_000](https://www.reddit.com/user/FOR_000/) |
| Sugerencias | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**Cambios principales**

| Función | Detalles |
| --- | --- |
| Modelos compatibles | 9 modelos: SDXL (incluidos Illustrious y Pony), FLUX.1 Dev, FLUX.1 Schnell, Z-Image, Qwen-Image 2.1, Krea 2, MOSS-Image, Anima, SD 1.5 |
| Cambio de modelo | Configuración automática del flujo de trabajo; prompts y ajustes conservados para cada modelo |
| Gestión de nodos | Conexión y retirada automáticas de los nodos de cada función |
| LoRA | Hasta 200 conjuntos guardados con sus palabras de activación |
| ADetailer | Hasta 200 ranuras |
| Ultimate SD Upscale | Panel de configuración propio |
| Galería | Hasta 2 000 000 de imágenes (actualmente 20 000) |
| Guardado de imágenes | 11 formatos de archivo |
| Copia de los ajustes | Ajustes actuales guardados como imagen y recuperados con COPY |
| Organización de ventanas | Ventanas minimizadas y notas ordenadas con un clic, con indicación de su posición original |
| Manual de uso | Líneas guía desde los títulos hasta las funciones del panel |
| Idiomas | Se añaden el alemán, el hindi, el polaco y el indonesio (16 idiomas en total) |

⭐ Las estrellas en este repositorio ayudan a adelantar la publicación.

*Los detalles pueden cambiar antes de la publicación.*

---

[Notas de la versión](RELEASE_NOTES.md) · [Descarga · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Recupera hasta **20 000 imágenes guardadas** en la galería de ComfyUI. Elige una para ampliarla o retocarla y conserva el original. Esta extensión gratuita y de código abierto permite recuperar archivos PNG, JPEG y WebP sin un punto de control ni extensiones de galería adicionales.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Descargar el vídeo en alta calidad](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

El vídeo y las capturas de pantalla muestran la versión de desarrollo **v3.15.11**, anterior a las pruebas finales y a la depuración. Todas las funciones que se muestran y su implementación son idénticas a las de la versión **v3.21**.

![Visual Finisher · Galería](../images/01_hero.webp)

*Los ajustes varían entre las capturas. Tras la instalación, el panel muestra v3.21.*

Primera publicación 2026-12-03 · Última revisión 2026-12-16 (KST)

## Instalación

Guarda los flujos y resultados temporales que quieras conservar. Cierra ComfyUI. Descarga `Visual_Finisher_v3.21_Patch1.zip` desde [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) y extrae la carpeta `Visual-Finisher` completa en `ComfyUI/custom_nodes`. Comprueba que existe el archivo indicado debajo. Reinicia ComfyUI y pulsa **Ctrl+F5** en el navegador.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>Instalación · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### Actualización

Haz una copia de tus ejemplos editados y cierra ComfyUI. Sustituye los archivos en la misma carpeta, incluida `i18n`. Mantén una sola instalación. Mueve la antigua carpeta `ComfyUI-Restore-Studio` fuera de `ComfyUI/custom_nodes`. Tras reiniciar, pulsa **Ctrl+F5** y abre [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) en una pestaña nueva para ver los ajustes iniciales. Prueba los flujos antiguos en copias.

En una copia de un flujo antiguo compatible, usa <strong>Configurar ocho ranuras</strong> o <strong>Añadir 5–8</strong>. Para cambiar solo el tamaño de guía, edita ese campo en cada pestaña y pulsa <strong>Aplicar</strong>. <strong>Predeterminados</strong> restablece también otros campos. La conversión de nodos anteriores depende de ComfyUI.

El [flujo de trabajo](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json) archivado en la carpeta `workflows/legacy/` del repositorio es exclusivo de Restore Studio v2.05. Visual Finisher v3.21 no lo admite.

## Restaurar imágenes

Abre un flujo con un nodo **Save Image** o **Preview Image**. Pulsa **Visual Finisher** en la barra de herramientas y elige la salida. Revisa <strong>Carpeta de origen</strong>, pon un valor de 1 a 3 en <strong>Imágenes a restaurar</strong> para la primera prueba y pulsa <strong>Restaurar imágenes</strong>. De forma predeterminada se buscan imágenes en `ComfyUI/output`. Se muestran hasta 20 por página, empezando por las modificadas más recientemente.

<details>
<summary>Restaurar imágenes · Nodo de salida · Procesar imagen seleccionada (Versión pública anterior)</summary>

![Restaurar imágenes](../images/02_gallery_restore.webp)

![ComfyUI · Nodo de salida](../images/03_canvas_integration.webp)

![Procesar imagen seleccionada](../images/04_selection_toolbox.webp)

[Versión pública anterior · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## Inicio rápido

Abre el flujo Advanced incluido. En «Punto de control», elige un modelo SDXL instalado. Deja Hires fix desactivado, elige un ejemplo en «Estilo» y pulsa «Generar imágenes». Verás el resultado en «Último lote».

El nuevo flujo Advanced empieza con «Superdeportivo 00 - Original». Elige un estilo del 00 al 05. Desactiva ADetailer temporalmente para comparar 04 y 02 antes del retoque fotorrealista.

### ✦ Iniciar posprocesamiento

Elige una imagen. «Hires automático» incluye Hires fix solo esta vez. «Personalizado» aplica las etapas marcadas. Compara «Antes» y «Después». Usa «Guardar como…» para guardar una copia. También puedes hacer clic con el botón derecho en la imagen y elegir «Guardar como…» en el menú.

Cada ampliación parte del archivo seleccionado. A 2×, las dimensiones pasan de **1360 × 768 a 2720 × 1536 y luego a 5440 × 3072**. Vuelve a elegir el original para comparar. El cálculo considera el tamaño del lote y la memoria de vídeo disponible. Reduce la resolución, el factor de escala o el tamaño del lote si hace falta.

### Carpetas de modelos

Necesitas tu propio punto de control SDXL. Para las cuatro correcciones predeterminadas, instala **ComfyUI Impact Pack**, **Impact Subpack** y los cuatro detectores que figuran abajo. Instala los nodos opcionales con ComfyUI Manager o en `ComfyUI/custom_nodes`. Reinicia y vuelve a abrir el flujo. Pulsa una fila bloqueada para ver qué falta.

| Ajuste | Modelo | Carpeta |
| --- | --- | --- |
| Punto de control | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · Rostro | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · Manos | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · Persona de cuerpo entero | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · Ropa | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| Vista en directo | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

En una ruta compatible, elige <strong>Marca para conectar</strong>. El panel muestra los componentes que faltan y las alternativas instaladas. Las omisiones automáticas se desactivan al instalar las dependencias. Las manuales se mantienen. En el lienzo, **Ctrl+Z** deshace la conexión y **Ctrl+Y** la rehace.

## Editar prompts · Estilo

Describe a la izquierda lo que quieres y a la derecha lo que deseas evitar. Pulsa «Aplicar» o Ctrl+Intro. En el lienzo, Ctrl+Z deshace la última aplicación. Esc conserva el borrador y «Cancelar» descarta los cambios.

En el flujo avanzado, al escribir o pegar texto en el prompt positivo o negativo estándar del lienzo, se desactivan los prompts dinámicos solo para ese campo. Genera una imagen para ver el resultado. Vuelve a activar el interruptor para usar el texto dinámico que se conserva.

«＋ Añadir estilo» añade ambos textos a la colección abierta. «Archivos de estilos» permite cambiar de colección. Para guardar el par por separado, elige «Carpeta predeterminada» o «Carpeta del usuario».

Con **Ctrl+S** guardas los dos prompts sin aplicarlos al lienzo. Importa los CSV de solo lectura como copias JSON. Al cambiar de colección se mantienen los prompts del lienzo. Si confirmas la eliminación de un archivo en la carpeta predeterminada, también se borran todas sus entradas.

| Carpeta | Carpeta predeterminada | Carpeta del usuario |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### Ejemplos

Superdeportivo 00 - Original · Superdeportivo 01 - Renderizado 3D · Superdeportivo 02 - Acuarela · Superdeportivo 03 - Óleo · Superdeportivo 04 - Anime · Superdeportivo 05 - Ciberpunk

<details>
<summary>Editar prompts · Archivos de estilos</summary>

![Editar prompts](../images/09_prompts.webp)

![Estilo](../images/10_styles.webp)

</details>

## Ajustes de generación

Ajusta las dimensiones con «Ancho» y «Alto». «Número de lotes» indica el número de ejecuciones y «Tamaño del lote» las imágenes por ejecución. Para comparar ajustes, desactiva «Semilla aleatoria» y usa la misma semilla. «■ Detener ejecución actual» detiene la ejecución actual. «■ Detener todo el lote» también cancela el resto del lote.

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

<details>
<summary>Muestreador · Programador · Vista en directo</summary>

![Muestreador](../images/12_sampler.webp)

![Programador](../images/13_scheduler.webp)

![Vista en directo · Generación base](../images/08_generation_console.webp)

</details>

## Posprocesamiento · Detallador

Hires fix amplía la imagen. Cuanto mayor sea «Reducción de ruido», más puede cambiar el original. Activa ADetailer, elige un número, revisa el modelo de detección y los textos y pulsa «Aplicar». Las correcciones se aplican por orden numérico. Si aparece un aviso de memoria, reduce la resolución o el tamaño del lote.

Los campos vacíos heredan la condición de entrada correspondiente. Un asterisco marca los cambios pendientes. Pulsa <strong>Aplicar</strong> en cada pestaña modificada y guarda el flujo. Para probar solo el retoque facial, deja activa únicamente la ranura 1, desactiva Hires fix y Refiner, elige el original y pulsa <strong>Personalizado</strong>.

La vista previa se limpia al cambiar de ranura. Si hay varias activas y no se identifica el origen de un fotograma, aparece un aviso y el trabajo continúa. El lado mayor de la vista previa puede llegar a 4096 px sin afectar al tamaño guardado.

![Cancelar posprocesamiento · Vista previa de ADetailer](../images/05_postprocess_progress.webp)

## Galería · Almacenamiento de resultados

Usa «Elegir carpeta de origen…» y después «Restaurar imágenes» para recuperar imágenes guardadas. Para las del lienzo usa «Cargar imágenes generadas». «Ampliar» amplía la vista y «Ajustar a la ventana» muestra la imagen completa. Usa «Elegir carpeta de resultados…» para conservar los resultados del posprocesamiento. Los archivos temporales pueden desaparecer al reiniciar.

Cada ejecución crea una subcarpeta en la carpeta de resultados elegida. Para comparar tras reiniciar, guarda originales y resultados fuera de la carpeta temporal y activa <strong>Recuperar historial al reiniciar</strong>. El nodo de salida determina dónde se guarda la generación normal.

Haz doble clic para ampliar, usa la rueda para ajustar el zoom y arrastra la imagen para desplazarte. **1:1** muestra los píxeles reales y **Esc** vuelve al panel. Con el botón derecho puedes copiar la imagen o consultar sus metadatos. Comprueba los prompts incluidos antes de compartir un PNG.

Al volver a la cuadrícula en Nodes 2.0 se borra la selección anterior. Abre una imagen y espera a que se cargue antes de usar **Original** o <strong>Procesar imagen seleccionada</strong>. Se comprueba otra vez el archivo antes de enviar la tarea.

<details>
<summary>Ampliar (Versión pública anterior)</summary>

![Ampliar](../images/07_view_larger.webp)

</details>

## Manual de uso

Visual Finisher reúne los controles junto a la vista previa para que puedas concentrarte en la imagen. Ajusta cada opción y observa el resultado sin pasar de un nodo a otro.

## Memo · Aviso

Pulsa Memo a la izquierda para anotar ajustes, textos o ideas. El borrador se conserva en este navegador. Con «Guardar archivo» puedes aceptar Memo001.txt o escribir otro nombre. «Carpeta del usuario» propone UserMemo001.txt. «Abrir archivo» abre archivos de texto UTF-8.

Arrastra la barra de título para mover la ventana y la esquina inferior derecha para cambiar su tamaño. Los avisos permanecen hasta que pulses ×. Cambia el idioma en Language, junto al globo.

Las paradas normales solo se indican en la barra de estado. La ventana de avisos muestra el mensaje de error original de ComfyUI.

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

El primer selector sincroniza 11 idiomas con ComfyUI. El ucraniano cambia solo el panel. Al seleccionar un idioma principal se reanuda la sincronización. El navegador recuerda la elección. Los textos sin traducir aparecen en inglés.

## Licencia y contacto

La edición estándar es gratuita bajo la licencia [GNU AGPL-3.0](../../LICENSE). La edición para empresas e investigación está en fase de diseño y aspira a gestionar registros de hasta **20 000 millones de imágenes**. Contacta con el desarrollador para licencias comerciales, implantación, asesoramiento técnico o colaboraciones.

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

Otros proyectos · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

Guía técnica · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Historial de desarrollo (EN / 한국어)](../reference/history.md)

[Notas de la versión](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
