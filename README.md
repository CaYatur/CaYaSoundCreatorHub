# CaYa Sound Creator Hub

Tarayıcı üzerinde çalışan, çok katmanlı ve kolay kullanımlı bir müzik oluşturma uygulaması.

Karelere tıklayarak notalar yerleştirebilir, farklı ses katmanları oluşturabilir, her katmanın enstrüman ve ses tasarımı ayarlarını ayrı ayrı düzenleyebilir, melodiyi oynatabilir ve döngüye alabilirsiniz.

## Özellikler

- Çok katmanlı melodi düzenleme
- Kare tabanlı piano roll
- 16, 32, 64 veya 4–128 arasında özel adım sayısı
- Katman başına bağımsız nota uzunluğu
- Katman başına bağımsız sönümleme
- Tempo kontrolü
- Oynatma, durdurma ve döngü
- Otomatik tarayıcı kaydı
- Hazır örnek melodi
- Yatay kaydırılabilir uzun melodi alanı
- Mobil ve masaüstü uyumlu arayüz

## Ses Modları

- Yumuşak Tuşlar
- Kristal
- Sub Bas
- Retro Lead
- Pluck
- Sıcak Pad
- Organ
- Çan
- 8-bit Chip
- Parlak Lead
- Boşluklu Synth
- Derin Bas

## Katman Başına Ses Ayarları

Her katman kendi ayarlarını ayrı olarak saklar:

- Ses seviyesi
- Stereo konumu
- Attack
- Sönümleme
- Filtre frekansı
- Rezonans
- Detune
- Oktav
- Dalga formu
- Nota uzunluğu

## Kullanım

1. `Yeni katman` düğmesiyle bir ses katmanı oluşturun.
2. Katman için bir enstrüman seçin.
3. Melodi alanındaki karelere tıklayarak notaları ekleyin.
4. Nota uzunluğu ve sönümleme seçeneklerini ayarlayın.
5. `Oynat` düğmesiyle melodiyi dinleyin.
6. Gerekirse adım sayısını 16, 32, 64 veya özel bir değer olarak değiştirin.

Bir notayı kaldırmak için aynı kareye tekrar tıklayın.

## Çalıştırma

Proje bağımlılık gerektirmez. Modern bir tarayıcıda `index.html` dosyasını açmanız yeterlidir.

Yerel bir HTTP sunucusu kullanmak isterseniz Python ile:

```bash
python -m http.server 8080
```

Ardından tarayıcıda `http://localhost:8080` adresini açın.

## Teknolojiler

- HTML5
- CSS3
- Vanilla JavaScript
- Web Audio API
- Local Storage

## Proje Yapısı

```text
CaYaSoundCreatorHub/
├── index.html
├── styles.css
├── app.js
├── README.md
└── .gitignore
```

## Veri Saklama

Projeler tarayıcının `localStorage` alanında otomatik olarak saklanır. Tarayıcı verileri temizlenirse kayıtlı proje de silinebilir.
