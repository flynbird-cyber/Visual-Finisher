# Visual Finisher for ComfyUI v3.21 · Sürüm notları

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Temel dil · Türkçe</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="../ja/RELEASE_NOTES.md">日本語</a> · <a href="../zh/RELEASE_NOTES.md">简体中文</a><br><a href="../zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="../fr/RELEASE_NOTES.md">Français</a> · <a href="../es/RELEASE_NOTES.md">Español</a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="../pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="RELEASE_NOTES.md"><strong>Türkçe</strong></a> · <a href="../it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[Kullanım kılavuzu](README.md) · [İndir · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

İlk sürüm 2026-12-03 · Son düzenleme 2026-12-16 (KST)

> **v3.21 · Patch 1** — “Farklı kaydet” ile adı değiştirilen görüntünün özgün uzantısı artık korunur. Daha önce `02` adıyla kaydettiğiniz PNG dosyasını Windows’ta F2 tuşuna basarak `02.png` olarak yeniden adlandırın.

Kayıtlı bir görüntü seçin, yalnızca istediğiniz düzeltmeleri uygulayın ve sonucu özgün görüntüyle karşılaştırın. Yeni panel istemleri, üretimi ve son işlemeyi önizlemenin yanında toplar.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Videoyu yüksek kalitede indir](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 MB

Videoda ve ekran görüntülerinde görünen **v3.15.11**, son testler ve hata ayıklama öncesindeki geliştirme sürümüdür. Gösterilen tüm özellikler ve bunların uygulanış biçimleri **v3.21** sürümündekilerle aynıdır.

![Visual Finisher · Galeri](../images/01_hero.webp)

*Ekran görüntülerinde farklı ayarlar kullanılmıştır. Kurulumdan sonra panelde v3.21 görünür.*

## v3.21 ile gelen yenilikler

### Görüntüleri geri yükle · Galeri

ComfyUI içinde **20.000 kayıtlı görüntüye** kadar bir galeri açın. Büyütmek veya düzeltmek istediğiniz görüntüyü seçin ve özgün dosyayı koruyun. Bu ücretsiz ve açık kaynaklı uzantı, model yüklemeden ve ek bir galeri uzantısı gerektirmeden PNG, JPEG ve WebP dosyalarını okur.

**Save Image** veya **Preview Image** düğümü içeren bir iş akışı açın. Araç çubuğunda **Visual Finisher** düğmesine tıklayın ve çıkışı seçin. <strong>Kaynak klasör ayarları</strong> bölümünü kontrol edin. İlk denemede <strong>Geri yüklenecek görüntü sayısı</strong> alanına 1 ile 3 arasında bir değer girip <strong>Görüntüleri geri yükle</strong> düğmesine basın. Galeri `ComfyUI/output` klasöründen başlayarak en son değiştirilen dosyaları önce gösterir. Her sayfada en fazla 20 görüntü bulunur.

Her çalıştırmada seçilen sonuç klasöründe bir alt klasör açılır. Yeniden başlattıktan sonra karşılaştırmaları korumak için özgün dosyaları ve sonuçları geçici klasör dışında tutun ve <strong>Yeniden başlatınca geçmişi yükle</strong> seçeneğini açın. Normal üretimi çıkış düğümü yönetir.

### ✦ Son işlemeyi başlat

<strong>Otomatik Hires</strong>, Hires fix işaretli olmasa bile bu özelliği geçerli ölçekte yalnızca o çalıştırmaya ekler. <strong>Özel</strong> yalnızca işaretli aşamaları çalıştırır. İkisi de mevcut ayarlarınızı korur. ComfyUI destekliyorsa ilgili işi durdurmak için <strong>Son işlemeyi iptal et</strong> düğmesine basın.

Her büyütme seçili dosyadan başlar. Ölçek 2× olduğunda **1360 × 768 → 2720 × 1536 → 5440 × 3072** olur. Karşılaştırma için özgün görüntüyü tekrar seçin. Bellek tahmini grup boyutuna ve kullanılabilir ekran kartı belleğine bağlıdır. Gerekirse çözünürlüğü, ölçeği veya grup boyutunu azaltın.

![Son işlemeyi iptal et · ADetailer önizlemesi](../images/05_postprocess_progress.webp)

### Örnekleyici · Zamanlayıcı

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

### İstemleri düzenle · Stil dosyaları

Olumlu ve olumsuz istemleri yan yana düzenleyin. Advanced tuvalinde standart bir istemi düzenlediğinizde yalnızca o taraftaki dinamik metin kapanır. Altı örnek kişisel dosyalarınızdan ayrı güncellenir. Dosya seçimini iptal ettiğinizde düzenleyici açık kalır.

Süper otomobil 00 - Özgün · Süper otomobil 01 - 3B görselleştirme · Süper otomobil 02 - Suluboya · Süper otomobil 03 - Yağlı boya · Süper otomobil 04 - Anime · Süper otomobil 05 - Siberpunk

### Ayrıntılandırıcı · Canlı önizleme

Sekiz düzeltme yuvası sırayla çalışır. Tüm modeller kurulmuşsa 1–4 açık, 5–8 kapalı ve boş istemlerle başlar. Sayaç açık yuvaları gösterir. Algılamayı doğrulamak için maskeyi ve görüntüyü inceleyin.

Yuvalar arasında önizleme temizlenir. Birden fazla yuva açıkken karenin hangi yuvaya ait olduğu belirlenemezse bir bildirim görüntülenir ve işlem devam eder. Önizlemenin uzun kenarı kaydedilen görüntünün boyutundan bağımsız olarak 4096 piksele ulaşabilir.

Uyumlu bir bağlantı yolunda <strong>Bağlamak için işaretleyin</strong> seçeneğini kullanın. Panel eksik bileşenleri ve kurulu alternatifleri listeler. Bağımlılıklar sağlandığında otomatik atlamalar kalkar, elle seçilenler korunur. Tuvalde **Ctrl+Z** bağlantıyı geri alır, **Ctrl+Y** yeniden kurar.

### Kullanım kılavuzu · Memo · Language

<strong>Kullanım kılavuzu</strong>, **Memo** ve bildirim pencerelerini taşıyabilir ve yeniden boyutlandırabilirsiniz. Normal durdurmalar durum satırında gösterilir. Yinelenen hata iletileri gruplanır. Beyaz küre ve **Language** her dilde görünür.

İlk menüdeki 11 dil ComfyUI ile eşitlenir. Ukraynaca yalnızca panel dilini değiştirir. Temel dillerden birini seçtiğinizde eşitleme sürer. Tarayıcı seçiminizi hatırlar. Çevirisi bulunmayan metinler İngilizce gösterilir.

### Üretim ayarları · ComfyUI

<strong>■ Geçerli işlemi durdur</strong> tek çalıştırmayı durdurur. <strong>■ Tüm grubu durdur</strong> aynı grupta kalan çalıştırmaları da durdurur. Bir işlem iptal beklerken tamamlansa bile tamamlanan, iptal edilen, başarısız olan ve henüz gönderilmeyen çalıştırmalar ayrı sayılır.

Rastgele mod ilk çalıştırmada ve yeniden açıldığında yeni bir tohum seçer. PNG içinde `NaN` işareti bulunsa bile eşleşen Dynamic Prompts metni yeniden işlemede kullanılabilir. Kaynak dosya korunur. Göndermeden önce etkin modeller ve çıkış yolları denetlenir.

Nodes 2.0 içinde küçük resimlere dönmek seçimi temizler. **Original** veya <strong>Seçili görüntüyü işle</strong> düğmesine basmadan önce görüntüyü açıp yüklenmesini bekleyin. Visual Finisher göndermeden önce hedefi yeniden doğrular.

## Kurulum · Güncelleme

İş akışlarınızı ve saklamak istediğiniz geçici sonuçları kaydedin. ComfyUI uygulamasını kapatın. [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) sayfasından `Visual_Finisher_v3.21_Patch1.zip` dosyasını indirin ve `Visual-Finisher` klasörünün tamamını `ComfyUI/custom_nodes` içine çıkarın. Aşağıdaki dosyanın yerinde olduğunu denetleyin. ComfyUI uygulamasını yeniden başlatıp tarayıcıda **Ctrl+F5** tuşlarına basın.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

Düzenlediğiniz örnekleri yedekleyin ve ComfyUI uygulamasını kapatın. `i18n` dâhil aynı klasördeki eşleşen dosyaları değiştirin. Tek bir kurulum bırakın. Eski `ComfyUI-Restore-Studio` klasörünü `ComfyUI/custom_nodes` dışına taşıyın. Yeniden başlatın, **Ctrl+F5** tuşlarına basın ve yeni varsayılanları görmek için [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) iş akışının temiz bir kopyasını yeni sekmede açın. Eski akışları birer kopya üzerinde deneyin.

Eski ve uyumlu bir iş akışının kopyasında <strong>Sekiz yuva ayarla</strong> veya <strong>5–8 ekle</strong> seçeneğini kullanın. Yalnızca kılavuz boyutunu değiştirmek için her yuvada bu alanı düzenleyip <strong>Uygula</strong> düğmesine basın. <strong>Varsayılanlar</strong> diğer alanları da sıfırlar. Eski düğümlerin dönüştürülmesi ComfyUI uygulamasına bağlıdır.

---

Teknik kılavuz · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Geliştirme geçmişi (EN / 한국어)](../reference/history.md)

[Kullanım kılavuzu](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
