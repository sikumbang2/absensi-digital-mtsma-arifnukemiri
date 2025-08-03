
const express = require('express');
const axios = require('axios');
const dayjs = require('dayjs');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const ABSENSI_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1PifwyYSuXiG-nMBQoDFWAclNfzKhiagzk6U992WkpRI/gviz/tq?tqx=out:json';
const DAFTAR_SISWA_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1HWipymDL7yCKwA6DF0c7NCpAhDILCVQLB0sePIGuW_E/gviz/tq?tqx=out:json';
const GOOGLE_FORM_ACTION = 'https://docs.google.com/forms/d/e/1FAIpQLSdmXd2mvKcQ7BJ2T4z1asthV-wPYa9mSRqhlUkW6uiLKmkkoA/formResponse';

const formEntries = {
  nama: 'entry.1391540876',
  nis: 'entry.1435747553',
  kelas: 'entry.1430595656',
  status: 'entry.1821602828',
  tanggal: 'entry.1788460733'
};

app.post('/submit-absensi', async (req, res) => {
  const { nama, nis, kelas, status, tanggal } = req.body;
  const formData = new URLSearchParams();
  formData.append(formEntries.nama, nama);
  formData.append(formEntries.nis, nis);
  formData.append(formEntries.kelas, kelas);
  formData.append(formEntries.status, status);
  formData.append(formEntries.tanggal, tanggal);

  try {
    await axios.post(GOOGLE_FORM_ACTION, formData.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    res.json({ success: true, message: '✅ Absensi berhasil dikirim!' });
  } catch (error) {
    res.json({ success: false, message: '❌ Gagal mengirim absensi.' });
  }
});

app.get('/statistik', async (req, res) => {
  try {
    const [absenRes, siswaRes] = await Promise.all([
      axios.get(ABSENSI_SPREADSHEET_URL),
      axios.get(DAFTAR_SISWA_SPREADSHEET_URL)
    ]);

    const parseData = (data) => JSON.parse(data.data.substr(47).slice(0, -2)).table.rows;

    const absensiData = parseData(absenRes);
    const siswaData = parseData(siswaRes);

    const today = dayjs().format('YYYY-MM-DD');
    const hadir = absensiData.filter(row => row.c[4]?.v === today && row.c[3]?.v === 'Hadir').length;
    const alpha = absensiData.filter(row => row.c[4]?.v === today && row.c[3]?.v === 'Alpha').length;
    const total = siswaData.length;

    res.json({ total, hadir, alpha });
  } catch (error) {
    res.status(500).json({ total: '-', hadir: '-', alpha: '-' });
  }
});

app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});
