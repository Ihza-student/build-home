// Form nota: foto, scan, koreksi, lalu kunci.
// Aturan yang dijaga di sini: nota terkunci tidak bisa diubah lagi.
// Perbaikan dibuat sebagai nota koreksi baru, jadi riwayat tetap utuh.

import { useEffect, useRef, useState } from 'react'
import { Lembar } from '../components/Lembar'
import { IsianPilih, IsianTeks, IsianUang, Isian, Tanda } from '../components/dasar'
import { useToko } from '../state/toko'
import { idBaru, simpanFoto, ambilFoto } from '../lib/db'
import { kompresGambar } from '../lib/gambar'
import { bacaNota } from '../lib/scan'
import { hariIni, uang, bacaAngka, jumlah as fJumlah } from '../lib/format'
import { hidup, totalItem } from '../lib/hitung'
import { SATUAN_LABEL, type ID, type Nota, type NotaItem, type Satuan } from '../lib/types'

interface Props {
  terbuka: boolean
  onTutup: () => void
  /** Bila diisi, form membuka nota yang sudah ada. */
  notaId?: ID
  /** Buka langsung ke kamera saat form dibuka. */
  langsungScan?: boolean
}

type Draf = {
  tanggal: string
  toko: string
  kategoriId: ID
  tahapId: string
  pembeliId: string
  items: NotaItem[]
  total: number
  ongkosKirim: number
  catatan: string
  fotoId: string
  hasilScan: string
}

const drafKosong = (kategoriId: ID): Draf => ({
  tanggal: hariIni(),
  toko: '',
  kategoriId,
  tahapId: '',
  pembeliId: '',
  items: [],
  total: 0,
  ongkosKirim: 0,
  catatan: '',
  fotoId: '',
  hasilScan: '',
})

export function FormNota({ terbuka, onTutup, notaId, langsungScan }: Props) {
  const { db, simpan, beriTahu, pengaturan } = useToko()
  const kategori = hidup(db.kategori).sort((a, b) => a.urutan - b.urutan)
  const pembeli = hidup(db.pembeli)
  const bahan = hidup(db.bahan)

  const [draf, setDraf] = useState<Draf>(() => drafKosong(kategori[0]?.id ?? ''))
  const [fotoData, setFotoData] = useState<string>('')
  const [statusScan, setStatusScan] = useState<string>('')
  const [sedangScan, setSedangScan] = useState(false)
  const [keyakinan, setKeyakinan] = useState<number | null>(null)
  const [totalDiubahTangan, setTotalDiubahTangan] = useState(false)
  const inputKamera = useRef<HTMLInputElement>(null)
  const inputGaleri = useRef<HTMLInputElement>(null)

  const notaLama = notaId ? db.nota.find((n) => n.id === notaId) : undefined
  const terkunci = notaLama?.status === 'terkunci'
  const tahapTersedia = hidup(db.tahap)
    .filter((t) => t.kategoriId === draf.kategoriId)
    .sort((a, b) => a.urutan - b.urutan)

  // Muat isi nota lama saat form dibuka.
  useEffect(() => {
    if (!terbuka) return
    if (notaLama) {
      setDraf({
        tanggal: notaLama.tanggal,
        toko: notaLama.toko,
        kategoriId: notaLama.kategoriId,
        tahapId: notaLama.tahapId ?? '',
        pembeliId: notaLama.pembeliId ?? '',
        items: notaLama.items,
        total: notaLama.total,
        ongkosKirim: notaLama.ongkosKirim,
        catatan: notaLama.catatan ?? '',
        fotoId: notaLama.fotoId ?? '',
        hasilScan: notaLama.hasilScan ?? '',
      })
      setTotalDiubahTangan(true)
      if (notaLama.fotoId) void ambilFoto(notaLama.fotoId).then((f) => setFotoData(f?.data ?? ''))
    } else {
      setDraf(drafKosong(kategori[0]?.id ?? ''))
      setFotoData('')
      setTotalDiubahTangan(false)
      setKeyakinan(null)
      setStatusScan('')
      if (langsungScan) setTimeout(() => inputKamera.current?.click(), 250)
    }
    // Sengaja hanya bergantung pada pembukaan form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terbuka, notaId])

  // Total mengikuti rincian selama belum diubah tangan.
  useEffect(() => {
    if (totalDiubahTangan) return
    const t = draf.items.reduce((s, i) => s + i.jumlah * i.hargaSatuan, 0) + draf.ongkosKirim
    if (t > 0) setDraf((d) => ({ ...d, total: t }))
  }, [draf.items, draf.ongkosKirim, totalDiubahTangan])

  async function terimaFoto(berkas: File | undefined, langsungBaca: boolean) {
    if (!berkas) return
    try {
      const siap = await kompresGambar(berkas)
      const id = draf.fotoId || idBaru()
      await simpanFoto({ id, diubah: Date.now(), data: siap.data, lebar: siap.lebar, tinggi: siap.tinggi })
      setFotoData(siap.data)
      setDraf((d) => ({ ...d, fotoId: id }))
      if (langsungBaca) await jalankanScan(siap.data)
    } catch {
      beriTahu('Foto gagal diproses. Coba ambil ulang atau isi manual.', 'bahaya')
    }
  }

  async function jalankanScan(data?: string) {
    const gambar = data ?? fotoData
    if (!gambar) {
      beriTahu('Ambil foto notanya dulu.', 'bahaya')
      return
    }
    setSedangScan(true)
    const pakaiAi = pengaturan.aiPenyedia !== 'mati' && pengaturan.aiKunci.trim().length > 10
    setStatusScan(pakaiAi ? 'Mengirim ke AI' : 'Menyiapkan pembaca')
    try {
      const hasil = await bacaNota(gambar, {
        ai: {
          penyedia: pengaturan.aiPenyedia,
          model: pengaturan.aiModel,
          kunci: pengaturan.aiKunci,
        },
        lapor: (tahap, rasio) => setStatusScan(`${tahap} ${Math.round(rasio * 100)}%`),
      })
      setKeyakinan(hasil.keyakinan)
      setDraf((d) => ({
        ...d,
        toko: hasil.toko || d.toko,
        tanggal: hasil.tanggal || d.tanggal,
        total: hasil.total || d.total,
        ongkosKirim: hasil.ongkosKirim || d.ongkosKirim,
        hasilScan: hasil.teksMentah,
        items: hasil.items.length
          ? hasil.items.map((i) => ({
              id: idBaru(),
              namaBahan: i.namaBahan,
              jumlah: i.jumlah,
              satuan: i.satuan,
              hargaSatuan: i.hargaSatuan,
              bahanId: cocokkanBahan(i.namaBahan),
            }))
          : d.items,
      }))
      if (hasil.total > 0) setTotalDiubahTangan(true)
      const asal = hasil.sumber === 'ai' ? 'AI' : 'pembaca offline'
      const jatuh = hasil.catatanCadangan ? ` AI gagal: ${hasil.catatanCadangan}` : ''
      setStatusScan(
        (hasil.total > 0
          ? `Dibaca ${asal}. Tolong dicek dulu angkanya.`
          : `Total tidak terbaca ${asal}. Isi manual, fotonya tetap tersimpan.`) + jatuh,
      )
    } catch (e) {
      const pesan = e instanceof Error ? e.message : ''
      setStatusScan(`Gagal membaca. Fotonya tetap tersimpan, isi manual saja. ${pesan}`.trim())
    } finally {
      setSedangScan(false)
    }
  }

  function cocokkanBahan(nama: string): string | undefined {
    const n = nama.toLowerCase()
    const ketemu = bahan.find(
      (b) =>
        n.includes(b.nama.toLowerCase().split(' ')[0] ?? '~') ||
        (b.aliasScan ?? []).some((a) => n.includes(a.toLowerCase())),
    )
    return ketemu?.id
  }

  const ubahItem = (id: string, ubah: Partial<NotaItem>) =>
    setDraf((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...ubah } : i)) }))

  const tambahItem = () =>
    setDraf((d) => ({
      ...d,
      items: [
        ...d.items,
        { id: idBaru(), namaBahan: '', jumlah: 1, satuan: 'buah' as Satuan, hargaSatuan: 0 },
      ],
    }))

  const hapusItem = (id: string) =>
    setDraf((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }))

  async function simpanNota(status: 'draf' | 'terkunci') {
    if (!draf.kategoriId) {
      beriTahu('Pilih kategori dulu.', 'bahaya')
      return
    }
    if (status === 'terkunci' && draf.total <= 0) {
      beriTahu('Total belanja belum diisi.', 'bahaya')
      return
    }
    if (status === 'terkunci' && !draf.tahapId) {
      beriTahu('Pilih tahap pekerjaannya, supaya biaya ikut terhitung di progress.', 'bahaya')
      return
    }

    const baris: Omit<Nota, 'id' | 'diubah'> & { id?: string } = {
      tanggal: draf.tanggal,
      toko: draf.toko.trim(),
      kategoriId: draf.kategoriId,
      tahapId: draf.tahapId || undefined,
      pembeliId: draf.pembeliId || undefined,
      items: draf.items.filter((i) => i.namaBahan.trim() || i.hargaSatuan > 0),
      total: draf.total,
      ongkosKirim: draf.ongkosKirim,
      catatan: draf.catatan.trim() || undefined,
      fotoId: draf.fotoId || undefined,
      status,
      hasilScan: draf.hasilScan || undefined,
      ...(notaId && !terkunci ? { id: notaId } : {}),
      ...(terkunci ? { koreksiDariId: notaId } : {}),
    }

    await simpan('nota', baris)

    // Harga terakhir tiap bahan ikut diperbarui, supaya perkiraan berikutnya lebih tepat.
    for (const item of baris.items) {
      if (!item.bahanId || item.hargaSatuan <= 0) continue
      const b = bahan.find((x) => x.id === item.bahanId)
      if (b && b.hargaTerakhir !== item.hargaSatuan) {
        await simpan('bahan', { ...b, hargaTerakhir: item.hargaSatuan })
      }
    }

    beriTahu(
      status === 'terkunci'
        ? terkunci
          ? 'Nota koreksi tersimpan dan terkunci.'
          : 'Nota dikunci. Keuangan dan progress sudah ikut berubah.'
        : 'Disimpan sebagai draf. Belum dihitung sebagai pengeluaran.',
    )
    onTutup()
  }

  const selisih = draf.total - (draf.items.reduce((s, i) => s + i.jumlah * i.hargaSatuan, 0) + draf.ongkosKirim)

  return (
    <Lembar
      terbuka={terbuka}
      onTutup={onTutup}
      judul={notaLama ? (terkunci ? 'Koreksi nota' : 'Ubah nota') : 'Nota belanja baru'}
      keterangan={
        terkunci
          ? 'Nota asli sudah dikunci. Yang kamu simpan di sini jadi catatan koreksi.'
          : 'Foto dulu, biar angkanya dibaca otomatis.'
      }
      kaki={
        <>
          <button className="tombol" onClick={() => void simpanNota('draf')} disabled={sedangScan}>
            Simpan draf
          </button>
          <button
            className="tombol tombol-utama"
            onClick={() => void simpanNota('terkunci')}
            disabled={sedangScan}
          >
            {terkunci ? 'Simpan koreksi' : 'Kunci nota'}
          </button>
        </>
      }
    >
      {/* Foto dan scan */}
      <div className="tumpuk">
        <input
          ref={inputKamera}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => void terimaFoto(e.target.files?.[0], true)}
        />
        <input
          ref={inputGaleri}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => void terimaFoto(e.target.files?.[0], true)}
        />

        {fotoData ? (
          <img
            src={fotoData}
            alt="Foto nota"
            style={{
              width: '100%',
              maxHeight: 260,
              objectFit: 'cover',
              borderRadius: 'var(--lengkung-kecil)',
              border: '1px solid var(--kaca-tepi)',
            }}
          />
        ) : null}

        <div className="baris" style={{ flexWrap: 'wrap' }}>
          <button className="tombol tombol-utama" onClick={() => inputKamera.current?.click()} disabled={sedangScan}>
            {fotoData ? 'Foto ulang' : 'Foto nota'}
          </button>
          <button className="tombol" onClick={() => inputGaleri.current?.click()} disabled={sedangScan}>
            Dari galeri
          </button>
          {fotoData ? (
            <button className="tombol" onClick={() => void jalankanScan()} disabled={sedangScan}>
              Baca ulang
            </button>
          ) : null}
        </div>

        {statusScan ? (
          <p className="bantuan" aria-live="polite">
            {sedangScan ? '\u00b7 ' : ''}
            {statusScan}
          </p>
        ) : null}

        {keyakinan !== null ? (
          <Tanda nada={keyakinan >= 0.7 ? 'aman' : keyakinan >= 0.45 ? 'waspada' : 'bahaya'}>
            Keyakinan baca {Math.round(keyakinan * 100)}%
            {keyakinan < 0.7 ? ' - cek angkanya' : ''}
          </Tanda>
        ) : null}
      </div>

      {/* Data pokok */}
      <div className="petak petak-2">
        <IsianTeks
          label="Tanggal"
          type="date"
          value={draf.tanggal}
          onChange={(e) => setDraf((d) => ({ ...d, tanggal: e.target.value }))}
        />
        <IsianTeks
          label="Toko"
          placeholder="TB Sumber Rejeki"
          value={draf.toko}
          onChange={(e) => setDraf((d) => ({ ...d, toko: e.target.value }))}
        />
      </div>

      <div className="petak petak-2">
        <IsianPilih
          label="Kategori"
          value={draf.kategoriId}
          onChange={(e) => setDraf((d) => ({ ...d, kategoriId: e.target.value, tahapId: '' }))}
        >
          {kategori.map((k) => (
            <option key={k.id} value={k.id}>
              {k.nama}
            </option>
          ))}
        </IsianPilih>
        <IsianPilih
          label="Tahap pekerjaan"
          bantuan="Wajib supaya biaya nyambung ke progress"
          value={draf.tahapId}
          onChange={(e) => setDraf((d) => ({ ...d, tahapId: e.target.value }))}
        >
          <option value="">Pilih tahap</option>
          {tahapTersedia.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nama}
            </option>
          ))}
        </IsianPilih>
      </div>

      <IsianPilih
        label="Yang belanja"
        value={draf.pembeliId}
        onChange={(e) => setDraf((d) => ({ ...d, pembeliId: e.target.value }))}
      >
        <option value="">Belum dipilih</option>
        {pembeli.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nama} ({p.peran})
          </option>
        ))}
      </IsianPilih>

      {/* Rincian */}
      <div className="tumpuk">
        <div className="baris-antara">
          <h3>Rincian belanja</h3>
          <button className="tombol tombol-kecil" onClick={tambahItem}>
            Tambah baris
          </button>
        </div>

        {draf.items.length === 0 ? (
          <p className="bantuan">
            Boleh dikosongkan. Kalau hanya totalnya yang penting, isi Total belanja di bawah.
          </p>
        ) : null}

        {draf.items.map((item) => (
          <div key={item.id} className="kaca" style={{ padding: 'var(--sela-2)' }}>
            <div className="tumpuk">
              <IsianTeks
                label="Bahan"
                list="daftar-bahan"
                value={item.namaBahan}
                placeholder="Semen, hebel, besi 10"
                onChange={(e) => ubahItem(item.id, { namaBahan: e.target.value, bahanId: cocokkanBahan(e.target.value) })}
              />
              <div className="petak petak-2">
                <IsianTeks
                  label="Jumlah"
                  inputMode="decimal"
                  value={item.jumlah ? String(item.jumlah) : ''}
                  onChange={(e) => ubahItem(item.id, { jumlah: bacaAngka(e.target.value) })}
                />
                <IsianPilih
                  label="Satuan"
                  value={item.satuan}
                  onChange={(e) => ubahItem(item.id, { satuan: e.target.value as Satuan })}
                >
                  {Object.entries(SATUAN_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </IsianPilih>
              </div>
              <IsianUang
                label="Harga satuan"
                nilai={item.hargaSatuan}
                onNilai={(n) => ubahItem(item.id, { hargaSatuan: n })}
              />
              <div className="baris-antara">
                <span className="lembut tabular">
                  {fJumlah(item.jumlah)} {SATUAN_LABEL[item.satuan]} = {uang(item.jumlah * item.hargaSatuan)}
                </span>
                <button className="tombol tombol-kecil tombol-bahaya" onClick={() => hapusItem(item.id)}>
                  Hapus
                </button>
              </div>
            </div>
          </div>
        ))}

        <datalist id="daftar-bahan">
          {bahan.map((b) => (
            <option key={b.id} value={b.nama} />
          ))}
        </datalist>
      </div>

      {/* Total */}
      <div className="petak petak-2">
        <IsianUang
          label="Ongkos kirim"
          nilai={draf.ongkosKirim}
          onNilai={(n) => setDraf((d) => ({ ...d, ongkosKirim: n }))}
        />
        <IsianUang
          label="Total belanja"
          nilai={draf.total}
          bantuan={
            draf.items.length && Math.abs(selisih) > 1
              ? `Beda ${uang(Math.abs(selisih))} dari rincian`
              : 'Angka ini yang masuk keuangan'
          }
          onNilai={(n) => {
            setTotalDiubahTangan(true)
            setDraf((d) => ({ ...d, total: n }))
          }}
        />
      </div>

      <Isian label="Catatan">
        <textarea
          value={draf.catatan}
          placeholder="Misalnya: sisa bata dikembalikan besok"
          onChange={(e) => setDraf((d) => ({ ...d, catatan: e.target.value }))}
        />
      </Isian>

      {draf.items.length > 0 ? (
        <p className="lembut tabular">
          Jumlah rincian: {uang(draf.items.reduce((s, i) => s + i.jumlah * i.hargaSatuan, 0))}
        </p>
      ) : null}
      {notaLama && !terkunci ? (
        <p className="bantuan">Nota ini masih draf, jadi belum dihitung sebagai pengeluaran.</p>
      ) : null}
      {notaLama && terkunci ? (
        <p className="bantuan">Nota asli: {uang(totalItem(notaLama) || notaLama.total)} di {notaLama.toko || 'toko tidak tercatat'}.</p>
      ) : null}
    </Lembar>
  )
}
