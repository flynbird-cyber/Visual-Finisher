# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Idioma principal · Português (Brasil)</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="../ja/README.md">日本語</a> · <a href="../zh/README.md">简体中文</a><br><a href="../zh-TW/README.md">繁體中文</a> · <a href="../fr/README.md">Français</a> · <a href="../es/README.md">Español</a> · <a href="../ru/README.md">Русский</a><br><a href="README.md"><strong>Português (Brasil)</strong></a> · <a href="../tr/README.md">Türkçe</a> · <a href="../it/README.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## Aviso · Próxima versão

Publicado em 1º de janeiro de 2027

| Item | Detalhes |
| --- | --- |
| Progresso | Mais de 90% dos recursos concluídos |
| Trabalho restante | Recursos adicionais de praticidade, testes básicos |
| Lançamento previsto | Em até 5 dias a partir de 1º de janeiro de 2027 |
| Condições de uso | Gratuito e de código aberto (AGPL-3.0) |
| Novidades | [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) deste repositório · Novas publicações do [perfil FOR_000 no Reddit](https://www.reddit.com/user/FOR_000/) |
| Sugestões | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**Principais mudanças**

| Recurso | Detalhes |
| --- | --- |
| Modelos compatíveis | 9 modelos: SDXL (incluindo Illustrious e Pony), FLUX.1 Dev, FLUX.1 Schnell, Z-Image, Qwen-Image 2.1, Krea 2, MOSS-Image, Anima, SD 1.5 |
| Troca de modelo | Configuração automática do fluxo de trabalho; prompts e ajustes mantidos para cada modelo |
| Gerenciamento de nós | Conexão e remoção automáticas dos nós de cada recurso |
| LoRA | Até 200 conjuntos salvos com as palavras de ativação |
| ADetailer | Até 200 espaços |
| Ultimate SD Upscale | Painel de configurações próprio |
| Galeria | Até 2.000.000 de imagens (atualmente 20.000) |
| Salvamento de imagens | 11 formatos de arquivo |
| Cópia dos ajustes | Ajustes atuais salvos como imagem e restaurados com COPY |
| Organização das janelas | Janelas minimizadas e anotações organizadas com um clique, com indicação da posição original |
| Manual de uso | Linhas-guia dos títulos até os recursos do painel |
| Idiomas | Inclusão de alemão, hindi, polonês e indonésio (16 idiomas no total) |

⭐ Estrelas neste repositório ajudam a antecipar o lançamento.

*Os detalhes podem mudar antes do lançamento.*

---

[Notas da versão](RELEASE_NOTES.md) · [Baixar · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Abra uma galeria com até **20.000 imagens salvas** no ComfyUI. Escolha uma imagem para ampliar ou retocar e mantenha o original. Esta extensão gratuita e de código aberto lê PNG, JPEG e WebP sem precisar carregar um checkpoint ou instalar outra extensão de galeria.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Baixar o vídeo em alta qualidade](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

O vídeo e as capturas de tela mostram a versão de desenvolvimento **v3.15.11**, anterior aos testes finais e à depuração. Todas as funções apresentadas e sua implementação são idênticas às da versão **v3.21**.

![Visual Finisher · Galeria](../images/01_hero.webp)

*As configurações variam entre as capturas de tela. Após a instalação, o painel exibe v3.21.*

Primeira versão 2026-12-03 · Revisão 2026-12-16 (KST)

## Instalação

Salve seus fluxos de trabalho e os resultados temporários que deseja guardar. Feche o ComfyUI. Baixe `Visual_Finisher_v3.21_Patch1.zip` em [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) e extraia a pasta `Visual-Finisher` inteira em `ComfyUI/custom_nodes`. Confira se o arquivo abaixo está no lugar, reinicie o ComfyUI e pressione **Ctrl+F5** no navegador.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>Instalação · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### Atualização

Faça uma cópia dos exemplos que editou e feche o ComfyUI. Substitua os arquivos correspondentes na mesma pasta, incluindo `i18n`. Mantenha apenas uma instalação. Mova a pasta antiga `ComfyUI-Restore-Studio` para fora de `ComfyUI/custom_nodes`. Reinicie, pressione **Ctrl+F5** e abra uma cópia nova de [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) em outra aba para ver os novos padrões. Teste os fluxos antigos em cópias.

Em uma cópia de um fluxo antigo compatível, use <strong>Configurar oito espaços</strong> ou <strong>Adicionar 5–8</strong>. Para mudar só o tamanho de guia, edite o valor em cada espaço e clique em <strong>Aplicar</strong>. A opção <strong>Padrões</strong> também redefine os outros campos. A conversão de nós antigos depende do ComfyUI.

O [fluxo de trabalho](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json) arquivado na pasta `workflows/legacy/` do repositório é exclusivo do Restore Studio v2.05. O Visual Finisher v3.21 não oferece suporte a ele.

## Restaurar imagens

Abra um fluxo com o nó **Save Image** ou **Preview Image**. Clique em **Visual Finisher** na barra de ferramentas e selecione a saída. Confira <strong>Pasta de origem</strong>, defina <strong>Imagens a restaurar</strong> como 1 a 3 para o primeiro teste e clique em <strong>Restaurar imagens</strong>. A galeria começa em `ComfyUI/output` e exibe até 20 arquivos por página, dos modificados mais recentemente aos mais antigos.

<details>
<summary>Restaurar imagens · Nó de saída · Processar imagem selecionada (Versão anterior)</summary>

![Restaurar imagens](../images/02_gallery_restore.webp)

![ComfyUI · Nó de saída](../images/03_canvas_integration.webp)

![Processar imagem selecionada](../images/04_selection_toolbox.webp)

[Versão anterior · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## Início rápido

Abra o fluxo Advanced incluído. Em “Checkpoint”, escolha um modelo SDXL instalado. Deixe Hires fix desativado, escolha um exemplo em “Estilo” e clique em “Gerar imagens”. Veja o resultado em “Último lote”.

O novo fluxo Advanced começa com “Supercarro 00 - Original”. Escolha um estilo de 00 a 05. Desative o ADetailer temporariamente para comparar 04 e 02 antes do retoque fotorrealista.

### ✦ Iniciar pós-processamento

Selecione uma imagem. “Hires automático” inclui o Hires fix apenas desta vez. “Personalizado” aplica as etapas marcadas. Compare “Antes” e “Depois” e use “Salvar como…” para guardar uma cópia. Você também pode clicar com o botão direito na imagem e selecionar “Salvar como…” no menu.

Cada ampliação parte do arquivo selecionado. Com escala de 2×, **1360 × 768 → 2720 × 1536 → 5440 × 3072**. Selecione o original de novo para comparar. A estimativa depende do tamanho do lote e da memória de vídeo disponível. Se necessário, reduza as dimensões, a escala ou o tamanho do lote.

### Pastas dos modelos

Escolha um checkpoint SDXL instalado. Para usar as quatro correções predefinidas, instale **ComfyUI Impact Pack**, **Impact Subpack** e os quatro detectores abaixo. Instale os nós opcionais pelo ComfyUI Manager ou em `ComfyUI/custom_nodes`, reinicie e reabra o fluxo. Clique em uma linha bloqueada para ver o que falta.

| Ajuste | Modelo | Pasta |
| --- | --- | --- |
| Checkpoint | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · Rosto | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · Mãos | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · Pessoa inteira | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · Roupa | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| Prévia ao vivo | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

Em um caminho compatível, use <strong>Marque para conectar</strong> para conectar um recurso. O painel mostra os componentes ausentes e as alternativas instaladas. Desvios automáticos são retirados quando as dependências ficam disponíveis. Desvios manuais permanecem. Na tela do fluxo, **Ctrl+Z** desfaz a conexão e **Ctrl+Y** a refaz.

## Editar prompts · Estilo

Descreva à esquerda o que deseja ver e à direita o que quer evitar. Clique em “Aplicar” ou pressione Ctrl+Enter. Na tela de nós, Ctrl+Z desfaz a última aplicação. Esc mantém o rascunho e “Cancelar” descarta as alterações.

No fluxo avançado, digitar ou colar texto em um prompt padrão na tela desativa os prompts dinâmicos apenas para o campo editado, positivo ou negativo. Gere uma imagem para ver o resultado. Ative a opção novamente para reutilizar o texto dinâmico anterior.

“＋ Adicionar estilo” adiciona os dois textos à coleção aberta. “Arquivos de estilos” permite trocar de coleção. Para salvar o par separadamente, escolha “Pasta padrão” ou “Pasta do usuário”.

No editor, **Ctrl+S** salva o par de prompts sem aplicá-lo. Para um CSV somente leitura, importe uma cópia em JSON. Trocar de coleção mantém os prompts da tela. Na pasta fixa, confirmar a exclusão apaga o arquivo inteiro e todas as entradas.

| Pasta | Pasta padrão | Pasta do usuário |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### Exemplos

Supercarro 00 - Original · Supercarro 01 - Renderização 3D · Supercarro 02 - Aquarela · Supercarro 03 - Pintura a óleo · Supercarro 04 - Anime · Supercarro 05 - Cyberpunk

<details>
<summary>Editar prompts · Arquivos de estilos</summary>

![Editar prompts](../images/09_prompts.webp)

![Estilo](../images/10_styles.webp)

</details>

## Ajustes de geração

Ajuste as dimensões com “Largura” e “Altura”. “Número de lotes” define o número de execuções e “Tamanho do lote” as imagens por execução. Para comparar ajustes, desative “Semente aleatória” e use a mesma semente. “■ Parar execução atual” interrompe a execução atual. “■ Parar todo o lote” também cancela o restante do lote.

O amostrador e o agendador se aplicam à geração base e ao Hires fix, mesmo quando o Hires fix está desativado. Ajuste cada um dos oito detalhadores separadamente na tela de nós. Os valores iniciais em todos os casos são Euler a (euler_ancestral) e Karras (karras).

O ZIP inclui um fluxo Advanced. Os modelos são obtidos separadamente. FreeU V2 na geração básica e os dois controles disponíveis de Dynamic Prompts começam ativos. Hires fix, Refiner e FreeU V2 no pós-processamento começam desativados.

| Ajuste | Valor padrão |
| --- | --- |
| Resolução | 1360 × 768 (85:48) |
| Passos / CFG | 47 / 7 |
| Semente aleatória | Ativado |
| Número de lotes / Tamanho do lote | 1 / 1 |
| Amostrador / Agendador | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | Desativado · Escala 2× · Passos em alta resolução 10 · Redução de ruído 0.10 |
| ADetailer | 1–4 Ativado · 5–8 Desativado · Tamanho de referência 1024 / Tamanho máximo 1024 |

<details>
<summary>Amostrador · Agendador · Prévia ao vivo</summary>

![Amostrador](../images/12_sampler.webp)

![Agendador](../images/13_scheduler.webp)

![Prévia ao vivo · Geração base](../images/08_generation_console.webp)

</details>

## Pós-processamento · Detalhador

Hires fix amplia a imagem. Quanto maior o valor de “Redução de ruído”, mais a imagem pode mudar. Ative ADetailer, escolha um número, confira o detector e os textos e clique em “Aplicar”. As correções seguem a ordem numérica. Se houver um aviso de memória, reduza a resolução ou o tamanho do lote.

Prompts em branco herdam as condições de entrada. Uma estrela indica edições pendentes. Clique em <strong>Aplicar</strong> em cada aba alterada e salve o fluxo. Para testar apenas a correção facial, deixe só o espaço 1 ativo, desative Hires fix e Refiner, selecione o original e clique em <strong>Personalizado</strong>.

A prévia é limpa ao trocar de espaço. Se vários estiverem ativos e não for possível identificar a origem de um quadro, o processamento continua com um aviso. O lado maior da prévia pode chegar a 4096 px, independentemente das dimensões da imagem salva.

![Cancelar pós-processamento · Prévia do ADetailer](../images/05_postprocess_progress.webp)

## Galeria · Armazenamento de resultados

Use “Escolher pasta de origem…” e depois “Restaurar imagens” para recuperar imagens salvas. Para imagens da tela de nós, use “Carregar imagens geradas”. “Ampliar” amplia a visualização e “Ajustar à janela” mostra a imagem inteira. Use “Escolher pasta de resultados…” para manter os resultados do pós-processamento. Arquivos temporários podem desaparecer ao reiniciar.

Cada execução cria uma subpasta na pasta de resultados escolhida. Para manter as comparações após reiniciar, guarde originais e resultados fora da pasta temporária e ative <strong>Retomar histórico após reiniciar</strong>. O nó de saída controla a geração comum.

Clique duas vezes para ampliar, gire a roda do mouse para ajustar o zoom e arraste para deslocar a imagem. **1:1** mostra os pixels no tamanho real. **Esc** volta ao painel. Clique com o botão direito para copiar a imagem ou consultar os metadados. Verifique os prompts incorporados antes de compartilhar um PNG.

Em Nodes 2.0, voltar à grade limpa a seleção. Abra a imagem e aguarde o carregamento antes de usar **Original** ou <strong>Processar imagem selecionada</strong>. O Visual Finisher verifica a imagem mais uma vez antes do envio.

<details>
<summary>Ampliar (Versão anterior)</summary>

![Ampliar](../images/07_view_larger.webp)

</details>

## Manual de uso

O Visual Finisher mantém as ferramentas perto da prévia para você se concentrar na imagem. Ajuste as opções e confira o resultado sem precisar alternar entre os nós.

## Memo · Aviso

Clique em Memo à esquerda para anotar configurações, textos ou ideias. O rascunho fica neste navegador. Em “Salvar arquivo”, aceite Memo001.txt ou digite outro nome. “Pasta do usuário” sugere UserMemo001.txt. “Abrir arquivo” abre arquivos de texto UTF-8.

Arraste a barra de título para mover a janela ou o canto inferior direito para redimensioná-la. Os avisos ficam visíveis até você clicar em ×. Para mudar de idioma, procure Language ao lado do globo.

Uma interrupção normal aparece apenas na barra de status. A janela de avisos mostra a mensagem de erro original do ComfyUI.

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

O primeiro seletor sincroniza 11 idiomas com o ComfyUI. O ucraniano altera só o painel. Selecionar um idioma principal retoma a sincronização. O navegador lembra a escolha. Textos sem tradução aparecem em inglês.

## Licença e contato

A edição padrão é gratuita sob a licença [GNU AGPL-3.0](../../LICENSE). A Enterprise & Research Edition é um projeto separado em fase de planejamento. A meta é gerenciar registros de até **20 bilhões de imagens**. Fale com o desenvolvedor para licenciamento comercial, implantação, consultoria técnica ou parcerias.

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

Outros projetos · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

Guia técnico · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Histórico de desenvolvimento (EN / 한국어)](../reference/history.md)

[Notas da versão](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
