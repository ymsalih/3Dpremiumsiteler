import Tasarim from './Karot.jsx'

// Şirketin bölümleri. Diğer iki tasarım sirket/arsiv içinde durur.
export default function Sirket(ozellik) {
  return <div className="sirket"><Tasarim {...ozellik} /></div>
}
