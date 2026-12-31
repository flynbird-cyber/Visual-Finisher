# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Temel dil · Türkçe</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="../ja/README.md">日本語</a> · <a href="../zh/README.md">简体中文</a><br><a href="../zh-TW/README.md">繁體中文</a> · <a href="../fr/README.md">Français</a> · <a href="../es/README.md">Español</a> · <a href="../ru/README.md">Русский</a><br><a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="README.md"><strong>Türkçe</strong></a> · <a href="../it/README.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## Duyuru · Yaklaşan sürüm

Yayım tarihi: 1 Ocak 2027

| Konu | Ayrıntılar |
| --- | --- |
| İlerleme | Tüm özelliklerin %90’ından fazlası tamamlandı |
| Kalan işler | Kullanımı kolaylaştıran ek özellikler, temel testler |
| Planlanan yayın | 1 Ocak 2027’den itibaren 5 gün içinde |
| Kullanım koşulları | Ücretsiz ve açık kaynak (AGPL-3.0) |
| Haberler | Bu depodaki [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [Reddit FOR_000 profilindeki](https://www.reddit.com/user/FOR_000/) yeni gönderiler |
| Öneriler | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**Başlıca değişiklikler**

| Özellik | Ayrıntılar |
| --- | --- |
| Desteklenen modeller | 9 model: SDXL (Illustrious ve Pony dahil), FLUX.1 Dev, FLUX.1 Schnell, Z-Image, Qwen-Image 2.1, Krea 2, MOSS-Image, Anima, SD 1.5 |
| Model değiştirme | İş akışının otomatik kurulumu; her model için istemler ve ayarlar korunur |
| Düğüm yönetimi | Her özelliğin düğümlerinin otomatik bağlanması ve kaldırılması |
| LoRA | Tetikleyici kelimeleriyle birlikte 200’e kadar kayıtlı set |
| ADetailer | 200’e kadar yuva |
| Ultimate SD Upscale | Ayrı ayarlar paneli |
| Galeri | 2.000.000’a kadar görüntü (şu anda 20.000) |
| Görüntü kaydetme | 11 dosya biçimi |
| Ayarları saklama | Geçerli ayarların görüntü olarak kaydedilmesi ve COPY ile geri yüklenmesi |
| Pencere düzenleme | Simge durumuna küçültülmüş pencerelerin ve notların tek tıkla düzenlenmesi, özgün yerlerinin gösterilmesi |
| Kullanım kılavuzu | Başlıklardan paneldeki ilgili özelliklere kılavuz çizgiler |
| Diller | Almanca, Hintçe, Lehçe ve Endonezce eklendi (toplam 16 dil) |

⭐ Bu depoya verilen yıldızlar, sürümün daha erken yayımlanmasına yardımcı olur.

*Ayrıntılar yayından önce değişebilir.*

---

[Sürüm notları](RELEASE_NOTES.md) · [İndir · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

ComfyUI içinde **20.000 kayıtlı görüntüye** kadar bir galeri açın. Büyütmek veya düzeltmek istediğiniz görüntüyü seçin ve özgün dosyayı koruyun. Bu ücretsiz ve açık kaynaklı uzantı, model yüklemeden ve ek bir galeri uzantısı gerektirmeden PNG, JPEG ve WebP dosyalarını okur.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Videoyu yüksek kalitede indir](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

Videoda ve ekran görüntülerinde görünen **v3.15.11**, son testler ve hata ayıklama öncesindeki geliştirme sürümüdür. Gösterilen tüm özellikler ve bunların uygulanış biçimleri **v3.21** sürümündekilerle aynıdır.

![Visual Finisher · Galeri](../images/01_hero.webp)

*Ekran görüntülerinde farklı ayarlar kullanılmıştır. Kurulumdan sonra panelde v3.21 görünür.*

İlk sürüm 2026-12-03 · Son düzenleme 2026-12-16 (KST)

## Kurulum

İş akışlarınızı ve saklamak istediğiniz geçici sonuçları kaydedin. ComfyUI uygulamasını kapatın. [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) sayfasından `Visual_Finisher_v3.21_Patch1.zip` dosyasını indirin ve `Visual-Finisher` klasörünün tamamını `ComfyUI/custom_nodes` içine çıkarın. Aşağıdaki dosyanın yerinde olduğunu denetleyin. ComfyUI uygulamasını yeniden başlatıp tarayıcıda **Ctrl+F5** tuşlarına basın.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>Kurulum · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### Güncelleme

Düzenlediğiniz örnekleri yedekleyin ve ComfyUI uygulamasını kapatın. `i18n` dâhil aynı klasördeki eşleşen dosyaları değiştirin. Tek bir kurulum bırakın. Eski `ComfyUI-Restore-Studio` klasörünü `ComfyUI/custom_nodes` dışına taşıyın. Yeniden başlatın, **Ctrl+F5** tuşlarına basın ve yeni varsayılanları görmek için [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) iş akışının temiz bir kopyasını yeni sekmede açın. Eski akışları birer kopya üzerinde deneyin.

Eski ve uyumlu bir iş akışının kopyasında <strong>Sekiz yuva ayarla</strong> veya <strong>5–8 ekle</strong> seçeneğini kullanın. Yalnızca kılavuz boyutunu değiştirmek için her yuvada bu alanı düzenleyip <strong>Uygula</strong> düğmesine basın. <strong>Varsayılanlar</strong> diğer alanları da sıfırlar. Eski düğümlerin dönüştürülmesi ComfyUI uygulamasına bağlıdır.

Deponun `workflows/legacy/` klasöründeki [iş akışı](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json) yalnızca Restore Studio v2.05 içindir. Visual Finisher v3.21 bu iş akışını desteklemez.

## Görüntüleri geri yükle

**Save Image** veya **Preview Image** düğümü içeren bir iş akışı açın. Araç çubuğunda **Visual Finisher** düğmesine tıklayın ve çıkışı seçin. <strong>Kaynak klasör ayarları</strong> bölümünü kontrol edin. İlk denemede <strong>Geri yüklenecek görüntü sayısı</strong> alanına 1 ile 3 arasında bir değer girip <strong>Görüntüleri geri yükle</strong> düğmesine basın. Galeri `ComfyUI/output` klasöründen başlayarak en son değiştirilen dosyaları önce gösterir. Her sayfada en fazla 20 görüntü bulunur.

<details>
<summary>Görüntüleri geri yükle · Çıkış düğümü · Seçili görüntüyü işle (Önceki sürüm)</summary>

![Görüntüleri geri yükle](../images/02_gallery_restore.webp)

![ComfyUI · Çıkış düğümü](../images/03_canvas_integration.webp)

![Seçili görüntüyü işle](../images/04_selection_toolbox.webp)

[Önceki sürüm · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## Hızlı başlangıç

Paketteki Advanced iş akışını açın. “Kontrol noktası” alanından kurulu bir SDXL modeli seçin. Hires fix kapalıyken “Stil” altında bir örnek seçip “Görüntü oluştur” düğmesine basın. Sonucu “Son grup” sekmesinde görebilirsiniz.

Yeni Advanced iş akışı “Süper otomobil 00 - Özgün” ile başlar. 00 ile 05 arasında bir stil seçin. 04 ve 02 stillerini fotogerçekçi rötuştan önce karşılaştırmak için ADetailer’ı geçici olarak kapatın.

### ✦ Son işlemeyi başlat

Bir görüntü seçin. “Otomatik Hires” yalnızca bu işlem için Hires fix özelliğini açar. “Özel” yalnızca işaretli aşamaları uygular. “Önce” ile “Sonra” görünümlerini karşılaştırın. Bir kopyasını saklamak için “Farklı kaydet…” düğmesini kullanın. Görsele sağ tıklayıp menüden “Farklı kaydet…” seçeneğini de seçebilirsiniz.

Her büyütme seçili dosyadan başlar. Ölçek 2× olduğunda **1360 × 768 → 2720 × 1536 → 5440 × 3072** olur. Karşılaştırma için özgün görüntüyü tekrar seçin. Bellek tahmini grup boyutuna ve kullanılabilir ekran kartı belleğine bağlıdır. Gerekirse çözünürlüğü, ölçeği veya grup boyutunu azaltın.

### Model klasörleri

Kendi SDXL modelinizi seçin. Dört hazır düzeltmenin tümü için **ComfyUI Impact Pack**, **Impact Subpack** ve aşağıdaki dört algılayıcıyı kurun. İsteğe bağlı düğümleri ComfyUI Manager ile veya `ComfyUI/custom_nodes` içine kurun. Uygulamayı yeniden başlatıp iş akışını tekrar açın. Eksikleri görmek için kilitli satıra tıklayın.

| Ayar | Model | Klasör |
| --- | --- | --- |
| Kontrol noktası | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · Yüz | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · Eller | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · Tüm vücut | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · Giysi | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| Canlı önizleme | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

Uyumlu bir bağlantı yolunda <strong>Bağlamak için işaretleyin</strong> seçeneğini kullanın. Panel eksik bileşenleri ve kurulu alternatifleri listeler. Bağımlılıklar sağlandığında otomatik atlamalar kalkar, elle seçilenler korunur. Tuvalde **Ctrl+Z** bağlantıyı geri alır, **Ctrl+Y** yeniden kurar.

## İstemleri düzenle · Stil

Solda görmek istediklerinizi, sağda kaçınmak istediklerinizi yazın. “Uygula” düğmesine veya Ctrl+Enter tuşlarına basın. Tuvalde Ctrl+Z son uygulamayı geri alır. Esc taslağı korur, “İptal” değişiklikleri siler.

Gelişmiş iş akışında tuvaldeki standart bir isteme doğrudan yazdığınızda veya metin yapıştırdığınızda dinamik istem yalnızca düzenlediğiniz pozitif ya da negatif alan için kapanır. Sonucu görmek için bir görüntü oluşturun. Önceki dinamik metni kullanmak için anahtarı yeniden açın.

“＋ Stil ekle” iki metni açık koleksiyona ekler. “Stil dosyaları” ile koleksiyon değiştirebilirsiniz. Metin çiftini ayrı kaydetmek için “Varsayılan klasör” veya “Kullanıcı klasörü” seçeneğini kullanın.

Düzenleyicide **Ctrl+S** ile istem çiftini uygulamadan kaydedebilirsiniz. Salt okunur CSV için JSON biçiminde bir kopya içe aktarın. Koleksiyon değiştiğinde tuvaldeki istemler korunur. Sabit klasörde silmeyi onaylarsanız dosyanın tamamı ve içerdiği tüm kayıtlar silinir.

| Klasör | Varsayılan klasör | Kullanıcı klasörü |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### Örnekler

Süper otomobil 00 - Özgün · Süper otomobil 01 - 3B görselleştirme · Süper otomobil 02 - Suluboya · Süper otomobil 03 - Yağlı boya · Süper otomobil 04 - Anime · Süper otomobil 05 - Siberpunk

<details>
<summary>İstemleri düzenle · Stil dosyaları</summary>

![İstemleri düzenle](../images/09_prompts.webp)

![Stil](../images/10_styles.webp)

</details>

## Üretim ayarları

“Genişlik” ve “Yükseklik” ile boyutları ayarlayın. “Grup sayısı” çalışma sayısını, “Grup boyutu” ise her çalışmada üretilecek görüntü sayısını belirler. Karşılaştırma için “Rastgele tohum” seçeneğini kapatıp aynı tohumu kullanın. “■ Geçerli işlemi durdur” geçerli çalışmayı durdurur. “■ Tüm grubu durdur” kalan işleri de iptal eder.

Örnekleyici ve zamanlayıcı seçimleri hem temel üretim hem de Hires fix için geçerlidir. Hires fix kapalıyken de ayarlar güncellenir ve anahtar kapalı kalır. Sekiz detaylandırıcıyı tuvalde ayrı ayrı ayarlayın. Hepsinin varsayılan değerleri Euler a (euler_ancestral) ve Karras (karras) olur.

ZIP dosyası bir Advanced iş akışı içerir. Modeller ayrıca edinilir. Temel üretim için FreeU V2 ve kullanılabilir iki Dynamic Prompts seçeneği başlangıçta açıktır. Hires fix, Refiner ve son işleme için FreeU V2 başlangıçta kapalıdır.

| Ayar | Varsayılan |
| --- | --- |
| Çözünürlük | 1360 × 768 (85:48) |
| Adımlar / CFG | 47 / 7 |
| Rastgele tohum | Açık |
| Grup sayısı / Grup boyutu | 1 / 1 |
| Örnekleyici / Zamanlayıcı | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | Kapalı · Ölçek 2× · Yüksek çözünürlük adımları 10 · Gürültü giderme 0.10 |
| ADetailer | 1–4 Açık · 5–8 Kapalı · Kılavuz boyutu 1024 / En büyük boyut 1024 |

<details>
<summary>Örnekleyici · Zamanlayıcı · Canlı önizleme</summary>

![Örnekleyici](../images/12_sampler.webp)

![Zamanlayıcı](../images/13_scheduler.webp)

![Canlı önizleme · Temel üretim](../images/08_generation_console.webp)

</details>

## Son işleme · Ayrıntılandırıcı

Hires fix görüntüyü büyütür. “Gürültü giderme” değeri arttıkça görüntü aslına göre daha fazla değişebilir. ADetailer özelliğini açın, bir numara seçin, algılama modelini ve metinleri kontrol edip “Uygula” düğmesine basın. Düzeltmeler numara sırasıyla uygulanır. Bellek uyarısı alırsanız çözünürlüğü veya parti boyutunu azaltın.

Boş istemler gelen koşulları devralır. Yıldız, bekleyen değişiklikleri gösterir. Düzenlediğiniz her sekmede <strong>Uygula</strong> düğmesine basıp iş akışını kaydedin. Yalnızca yüz düzeltmeyi denemek için sadece 1. yuvayı açık bırakın, Hires fix ile Refiner özelliklerini kapatın, özgün görüntüyü seçip <strong>Özel</strong> düğmesine basın.

Yuvalar arasında önizleme temizlenir. Birden fazla yuva açıkken karenin hangi yuvaya ait olduğu belirlenemezse bir bildirim görüntülenir ve işlem devam eder. Önizlemenin uzun kenarı kaydedilen görüntünün boyutundan bağımsız olarak 4096 piksele ulaşabilir.

![Son işlemeyi iptal et · ADetailer önizlemesi](../images/05_postprocess_progress.webp)

## Galeri · Sonuç depolama

Kayıtlı görüntüler için önce “Kaynak klasörü seç…”, sonra “Görüntüleri geri yükle” düğmesine basın. Tuvalde üretilen görüntüler için “Üretilen görüntüleri yükle” düğmesini kullanın. “Büyüt” görünümü büyütür, “Pencereye sığdır” görüntünün tamamını gösterir. Son işlem sonuçlarını saklamak için “Sonuç klasörünü seç…” düğmesini kullanın. Geçici dosyalar yeniden başlatıldığında silinebilir.

Her çalıştırmada seçilen sonuç klasöründe bir alt klasör açılır. Yeniden başlattıktan sonra karşılaştırmaları korumak için özgün dosyaları ve sonuçları geçici klasör dışında tutun ve <strong>Yeniden başlatınca geçmişi yükle</strong> seçeneğini açın. Normal üretimi çıkış düğümü yönetir.

Büyütmek için çift tıklayın. Tekerlekle yakınlaştırın ve sürükleyerek görüntüyü kaydırın. **1:1** pikselleri gerçek boyutunda gösterir. **Esc** ile panele dönün. Görüntüyü kopyalamak veya üst verileri incelemek için sağ tıklayın. PNG paylaşmadan önce gömülü istemleri kontrol edin.

Nodes 2.0 içinde küçük resimlere dönmek seçimi temizler. **Original** veya <strong>Seçili görüntüyü işle</strong> düğmesine basmadan önce görüntüyü açıp yüklenmesini bekleyin. Visual Finisher göndermeden önce hedefi yeniden doğrular.

<details>
<summary>Büyüt (Önceki sürüm)</summary>

![Büyüt](../images/07_view_larger.webp)

</details>

## Kullanım kılavuzu

Visual Finisher, görüntüye odaklanabilmeniz için sık kullanılan araçları önizlemenin yanına yerleştirir. Düğümler arasında geçiş yapmadan ayarları değiştirip sonucu görebilirsiniz.

## Memo · Bildirim

Ayarları, istemleri ve fikirleri kaydetmek için soldaki Memo düğmesine basın. Taslak bu tarayıcıda kalır. “Dosyaya kaydet” ile Memo001.txt adını kabul edin veya yeni bir ad yazın. “Kullanıcı klasörü” için UserMemo001.txt önerilir. “Dosya aç” UTF-8 metin dosyalarını açar.

Pencereyi başlık çubuğundan sürükleyin, boyutunu sağ alt köşeden değiştirin. Bildirimler × düğmesine basana kadar kalır. Dil seçmek için dünya simgesinin yanındaki Language alanını kullanın.

Normal durdurma sonucu yalnızca durum çubuğunda görünür. Bildirim penceresinde ComfyUI tarafından gönderilen hata mesajının özgün metni gösterilir.

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

İlk menüdeki 11 dil ComfyUI ile eşitlenir. Ukraynaca yalnızca panel dilini değiştirir. Temel dillerden birini seçtiğinizde eşitleme sürer. Tarayıcı seçiminizi hatırlar. Çevirisi bulunmayan metinler İngilizce gösterilir.

## Lisans ve iletişim

Standart sürüm [GNU AGPL-3.0](../../LICENSE) lisansıyla ücretsizdir. Ayrı bir proje olan Enterprise & Research Edition tasarım aşamasındadır. Hedef, **20 milyara kadar görüntünün** kayıtlarını yönetmektir. Ticari lisans, kurulum, teknik danışmanlık veya iş birliği için geliştiriciyle iletişime geçin.

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

Diğer projeler · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

Teknik kılavuz · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Geliştirme geçmişi (EN / 한국어)](../reference/history.md)

[Sürüm notları](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
