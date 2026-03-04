import React, { useRef, useState, useEffect } from 'react';
import { AlertCircle, Printer } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { getListingBilans, ListingItem } from '../services/api.tsx';
import { convertDateLong, formatDate, extraireCode } from '../services/function.tsx';
import EnteteHdm from '../components/EnteteHdm.tsx';

interface PrintableContentProps {
  startDate: string;
  endDate: string;
  listings: ListingItem[];
  getTotalPatients: () => number;
}

const PrintableContent: React.FC<PrintableContentProps> = ({
  startDate,
  endDate,
  listings,
  getTotalPatients
}) => (
  <div className="p-8">
    <EnteteHdm />

    <div className="mt-8 mb-6 text-center">
      <h1 className="text-2xl font-bold mb-2">JOURNAL DES BILANS DU LABORATOIRE</h1>
      <p className="text-gray-600">
        Période du {formatDate(new Date(startDate))} au {formatDate(new Date(endDate))}
      </p>
    </div>

    <table className="w-full border-collapse border border-gray-300 text-sm">
      <thead>
        <tr className="bg-gray-100">
          <th className="border border-gray-300 px-4 py-2 text-left w-1/6">Date & Heure</th>
          <th className="border border-gray-300 px-4 py-2 text-left w-1/4">Patient & Numéros</th>
          <th className="border border-gray-300 px-4 py-2 text-left w-1/4">Examens Facturés</th>
          <th className="border border-gray-300 px-4 py-2 text-left w-1/3">Examens Techniques</th>
        </tr>
      </thead>
      <tbody>
        {listings.map((item, index) => (
          <tr key={index}>
            <td className="border border-gray-300 px-4 py-2 align-top">{convertDateLong(item.date_save)}</td>
            <td className="border border-gray-300 px-4 py-2 align-top">
              <span className="font-bold">{item.patient_nom}</span> ({item.patient_code})<br />
              <span className="text-gray-600 text-xs">Facture N°: {item.num_facture}</span><br />
              <span className="text-gray-600 text-xs">Code labo: {item.code_labo}</span><br />
              {item.prescripteur && <span className="text-gray-500 italic text-xs">Prescr: {item.prescripteur}</span>}
            </td>
            <td className="border border-gray-300 px-4 py-2 align-top text-gray-800">
              {item.examens_factures || '-'}
            </td>
            <td className="border border-gray-300 px-4 py-2 align-top font-medium">
              {item.examens_techniques || '-'}
            </td>
          </tr>
        ))}
        {listings.length > 0 && (
          <tr className="bg-gray-100 font-bold border-t-2 border-gray-400">
            <td className="border border-gray-300 px-4 py-3" colSpan={4}>
              RÉCAPITULATIF : {listings.length} Bilans réalisés sur {getTotalPatients()} patient(s) unique(s).
            </td>
          </tr>
        )}
      </tbody>
    </table>

    <div className="mt-8 text-right text-sm text-gray-600">
      Imprimé le {formatDate(new Date())}
    </div>
  </div>
);


const ListingPage: React.FC = () => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialiser les dates depuis le localStorage (partagé avec Profil)
    const storedStart = localStorage.getItem('labo_filter_startDate');
    const storedEnd = localStorage.getItem('labo_filter_endDate');

    // Par défaut, sélectionner la date du jour de 00:00 à 23:59 si rien n'existe
    if (storedStart && storedEnd) {
      setStartDate(storedStart);
      setEndDate(storedEnd);
    } else {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      setStartDate(`${todayStr}T00:00`);
      setEndDate(`${todayStr}T23:59`);
    }
  }, []);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Journal_Bilans_Labo`,
  });


  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      setError('Veuillez sélectionner les dates de début et de fin');
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      setError('La date de fin doit être supérieure à la date de début');
      return;
    }

    // Sauvegarde en localStorage
    localStorage.setItem('labo_filter_startDate', startDate);
    localStorage.setItem('labo_filter_endDate', endDate);

    setIsLoading(true);
    setError(null);

    try {
      // Re-formater légèrement pour s'assurer que ça passe côté backend si besoin (YYYY-MM-DD HH:mm)
      // Les inputs datetime-local renvoient YYYY-MM-DDTHH:mm, on remplace le T par un espace pour MySQL
      const formattedStart = startDate.replace('T', ' ') + ':00';
      const formattedEnd = endDate.replace('T', ' ') + ':59';

      const data = await getListingBilans(formattedStart, formattedEnd);
      setListings(data);
    } catch (err) {
      setError('Erreur lors de la récupération des données');
    } finally {
      setIsLoading(false);
    }
  };

  const getTotalPatients = () => {
    const uniquePatients = new Set(listings.map(item => item.patient_code));
    return uniquePatients.size;
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">JOURNAL DES BILANS DU LABORATOIRE</h1>

      {listings.length > 0 && (
        <button
          onClick={() => handlePrint()}
          className="inline-flex items-center px-4 py-2 bg-[#464E77] text-white rounded-md hover:bg-[#363c5d]"
        >
          <Printer className="w-5 h-5 mr-2" />
          Imprimer le Journal
        </button>
      )}

      {/* Search form */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
                Date et heure de début
              </label>
              <input
                type="datetime-local"
                id="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-[#464E77] focus:border-[#464E77]"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-1">
                Date et heure de fin
              </label>
              <input
                type="datetime-local"
                id="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-[#464E77] focus:border-[#464E77]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 bg-[#464E77] text-white rounded-md hover:bg-[#363c5d] disabled:opacity-50"
            >
              {isLoading ? 'Chargement...' : 'Rechercher les bilans'}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center text-red-700">
            <AlertCircle className="w-5 h-5 mr-2" />
            {error}
          </div>
        )}

        {listings.length > 0 && (
          <div className="mt-6">
            <div className="mb-4 bg-blue-50 text-blue-800 px-4 py-3 rounded-md flex justify-between items-center font-medium shadow-sm">
              <span>Nombre total de bilans : <span className="font-bold text-lg">{listings.length}</span></span>
              <span>Nombre de patients reçus : <span className="font-bold text-lg">{getTotalPatients()}</span></span>
            </div>
            <div className="overflow-x-auto rounded-lg shadow ring-1 ring-black ring-opacity-5">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-[#464E77] text-white">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                      Date & Heure
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                      Examens Facturés
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                      Détail Technique
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {listings.map((item, index) => (
                    <tr key={index} className="hover:bg-blue-50 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap text-sm text-gray-900 border-r border-gray-100 align-top">
                        {convertDateLong(item.date_save)}
                        <br /><span className="text-xs text-gray-500">ID Bilan: {item.bilan_id}</span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap border-r border-gray-100 align-top">
                        <div className="text-sm font-bold text-gray-900">{item.patient_nom}</div>
                        <div className="text-xs text-gray-500 mb-1">{item.patient_code}</div>
                        <div className="text-xs text-gray-600"><span className="font-medium text-gray-800">Facture N°:</span> {item.num_facture}</div>
                        <div className="text-xs text-gray-600"><span className="font-medium text-gray-800">Code labo:</span> {item.code_labo}</div>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-800 whitespace-pre-line border-r border-gray-100 align-top">
                        {item.examens_factures ? item.examens_factures.split(', ').map((ex, i) => (
                          <div key={i} className="mb-px">• {extraireCode(ex)}</div>
                        )) : '-'}
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-gray-900 whitespace-pre-line align-top">
                        {item.examens_techniques ? item.examens_techniques.split(', ').map((ex, i) => (
                          <div key={i} className="mb-px">- {ex}</div>
                        )) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Hidden printable content */}
      <div className="hidden">
        <div ref={printRef}>
          <PrintableContent
            startDate={startDate}
            endDate={endDate}
            listings={listings}
            getTotalPatients={getTotalPatients}
          />
        </div>
      </div>
    </div>
  );
};

export default ListingPage;