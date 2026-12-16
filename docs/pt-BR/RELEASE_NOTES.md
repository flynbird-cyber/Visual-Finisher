# Visual Finisher for ComfyUI v3.21 · Notas da versão

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Idioma principal · Português (Brasil)</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="../ja/RELEASE_NOTES.md">日本語</a> · <a href="../zh/RELEASE_NOTES.md">简体中文</a><br><a href="../zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="../fr/RELEASE_NOTES.md">Français</a> · <a href="../es/RELEASE_NOTES.md">Español</a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="RELEASE_NOTES.md"><strong>Português (Brasil)</strong></a> · <a href="../tr/RELEASE_NOTES.md">Türkçe</a> · <a href="../it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[Guia do usuário](README.md) · [Baixar · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Primeira versão 2026-12-03 · Revisão 2026-12-16 (KST)

> **v3.21 · Patch 1** — Ao renomear uma cópia em «Salvar como», a extensão original é preservada. Se você salvou um PNG como `02`, pressione F2 no Windows e renomeie o arquivo para `02.png`.

Escolha uma imagem salva, aplique só as correções necessárias e compare o resultado com o original. O novo painel reúne prompts, geração e pós-processamento ao lado da prévia.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Baixar o vídeo em alta qualidade](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

O vídeo e as capturas de tela mostram a versão de desenvolvimento **v3.15.11**, anterior aos testes finais e à depuração. Todas as funções apresentadas e sua implementação são idênticas às da versão **v3.21**.

![Visual Finisher · Galeria](../images/01_hero.webp)

*As configurações variam entre as capturas de tela. Após a instalação, o painel exibe v3.21.*

## Novidades da v3.21

### Restaurar imagens · Galeria

Abra uma galeria com até **20.000 imagens salvas** no ComfyUI. Escolha uma imagem para ampliar ou retocar e mantenha o original. Esta extensão gratuita e de código aberto lê PNG, JPEG e WebP sem precisar carregar um checkpoint ou instalar outra extensão de galeria.

Abra um fluxo com o nó **Save Image** ou **Preview Image**. Clique em **Visual Finisher** na barra de ferramentas e selecione a saída. Confira <strong>Pasta de origem</strong>, defina <strong>Imagens a restaurar</strong> como 1 a 3 para o primeiro teste e clique em <strong>Restaurar imagens</strong>. A galeria começa em `ComfyUI/output` e exibe até 20 arquivos por página, dos modificados mais recentemente aos mais antigos.

Cada execução cria uma subpasta na pasta de resultados escolhida. Para manter as comparações após reiniciar, guarde originais e resultados fora da pasta temporária e ative <strong>Retomar histórico após reiniciar</strong>. O nó de saída controla a geração comum.

### ✦ Iniciar pós-processamento

<strong>Hires automático</strong> inclui o Hires fix na escala atual em uma única execução, mesmo com a opção desmarcada. <strong>Personalizado</strong> segue exatamente as etapas marcadas. Ambos preservam suas escolhas. Use <strong>Cancelar pós-processamento</strong> para interromper essa tarefa quando o ComfyUI permitir.

Cada ampliação parte do arquivo selecionado. Com escala de 2×, **1360 × 768 → 2720 × 1536 → 5440 × 3072**. Selecione o original de novo para comparar. A estimativa depende do tamanho do lote e da memória de vídeo disponível. Se necessário, reduza as dimensões, a escala ou o tamanho do lote.

![Cancelar pós-processamento · Prévia do ADetailer](../images/05_postprocess_progress.webp)

### Amostrador · Agendador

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

### Editar prompts · Arquivos de estilos

Edite os prompts positivo e negativo lado a lado. Editar um prompt padrão na tela do fluxo Advanced desativa o texto dinâmico só daquele lado. Os seis exemplos são atualizados separadamente dos arquivos pessoais. Cancelar a seleção de arquivo mantém o editor aberto.

Supercarro 00 - Original · Supercarro 01 - Renderização 3D · Supercarro 02 - Aquarela · Supercarro 03 - Pintura a óleo · Supercarro 04 - Anime · Supercarro 05 - Cyberpunk

### Detalhador · Prévia ao vivo

Os oito espaços de correção são executados em ordem. Com todos os modelos instalados, os espaços 1 a 4 começam ativos e os espaços 5 a 8 ficam desativados e com prompts em branco. O contador mostra quantos estão ativos. Confira a máscara e a imagem para confirmar a detecção.

A prévia é limpa ao trocar de espaço. Se vários estiverem ativos e não for possível identificar a origem de um quadro, o processamento continua com um aviso. O lado maior da prévia pode chegar a 4096 px, independentemente das dimensões da imagem salva.

Em um caminho compatível, use <strong>Marque para conectar</strong> para conectar um recurso. O painel mostra os componentes ausentes e as alternativas instaladas. Desvios automáticos são retirados quando as dependências ficam disponíveis. Desvios manuais permanecem. Na tela do fluxo, **Ctrl+Z** desfaz a conexão e **Ctrl+Y** a refaz.

### Manual de uso · Memo · Language

É possível mover e redimensionar <strong>Manual de uso</strong>, **Memo** e os avisos. Interrupções normais aparecem na linha de status. Mensagens repetidas do mesmo erro são agrupadas. O globo branco e **Language** ficam visíveis em todos os idiomas.

O primeiro seletor sincroniza 11 idiomas com o ComfyUI. O ucraniano altera só o painel. Selecionar um idioma principal retoma a sincronização. O navegador lembra a escolha. Textos sem tradução aparecem em inglês.

### Ajustes de geração · ComfyUI

<strong>■ Parar execução atual</strong> interrompe uma execução. <strong>■ Parar todo o lote</strong> também interrompe as execuções restantes do lote. As contagens separam execuções concluídas, canceladas, com falha e ainda não enviadas, mesmo quando uma execução termina durante o cancelamento.

O modo aleatório sorteia uma nova semente na primeira execução e ao ser reativado. O reprocessamento pode reutilizar o texto correspondente de Dynamic Prompts em um PNG mesmo com o marcador `NaN`. O arquivo original é preservado. Os modelos ativos e os caminhos de saída são verificados antes do envio.

Em Nodes 2.0, voltar à grade limpa a seleção. Abra a imagem e aguarde o carregamento antes de usar **Original** ou <strong>Processar imagem selecionada</strong>. O Visual Finisher verifica a imagem mais uma vez antes do envio.

## Instalação · Atualização

Salve seus fluxos de trabalho e os resultados temporários que deseja guardar. Feche o ComfyUI. Baixe `Visual_Finisher_v3.21_Patch1.zip` em [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) e extraia a pasta `Visual-Finisher` inteira em `ComfyUI/custom_nodes`. Confira se o arquivo abaixo está no lugar, reinicie o ComfyUI e pressione **Ctrl+F5** no navegador.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

Faça uma cópia dos exemplos que editou e feche o ComfyUI. Substitua os arquivos correspondentes na mesma pasta, incluindo `i18n`. Mantenha apenas uma instalação. Mova a pasta antiga `ComfyUI-Restore-Studio` para fora de `ComfyUI/custom_nodes`. Reinicie, pressione **Ctrl+F5** e abra uma cópia nova de [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) em outra aba para ver os novos padrões. Teste os fluxos antigos em cópias.

Em uma cópia de um fluxo antigo compatível, use <strong>Configurar oito espaços</strong> ou <strong>Adicionar 5–8</strong>. Para mudar só o tamanho de guia, edite o valor em cada espaço e clique em <strong>Aplicar</strong>. A opção <strong>Padrões</strong> também redefine os outros campos. A conversão de nós antigos depende do ComfyUI.

---

Guia técnico · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Histórico de desenvolvimento (EN / 한국어)](../reference/history.md)

[Guia do usuário](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
