import React, { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { authenticatedFetch } from '../services/auth.tsx';
import { CategorieExamen, checkBilanExists, createBilan, ListeExams, getListeExams, getExaminationCategories, getPrescribers, getSampleTypes, Prescripteur, getInvoiceServices, getPatientLabCode } from '../services/api.tsx';
import { extraireCode } from '../services/function.tsx';

interface NewBilanModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientName: string;
  patientCode: string;
  patientSexe: string;
  patientAge: number;
  patientAgeUnit: string;
}

interface Invoice {
  id: string;
  id_fac: string;
  prescripteur: string;
}

interface SampleType {
  id: string;
  designation: string;
}

interface DynamicRow {
  id: string;
  examen_facture: string;
  examen_technique: string;
  valeurs_usuelle: string;
  resultat: string;
  isFromInvoice: boolean;
}

const NewBilanModal: React.FC<NewBilanModalProps> = ({ isOpen, onClose, patientName, patientCode, patientAge, patientAgeUnit, patientSexe }) => {
  const [numFacture, setNumFacture] = useState('');
  const [numBilan, setNumBilan] = useState('');
  const [prescripteur, setPrescripteur] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedEchantillons, setSelectedEchantillons] = useState<string[]>([]);
  const [examensLabo, setExamensLabo] = useState<ListeExams[]>([]);

  const [dynamicRows, setDynamicRows] = useState<DynamicRow[]>([]);
  const [isInvoiceChecking, setIsInvoiceChecking] = useState(false);

  const [invoiceSuggestions, setInvoiceSuggestions] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [prescripteurs, setPrescripteurs] = useState<Prescripteur[]>([]);
  const [categories, setCategories] = useState<CategorieExamen[]>([]);
  const [typeEchantillons, setTypeEchantillons] = useState<SampleType[]>([]);

  useEffect(() => {
    const fetchMetaData = async () => {
      const data = await getPrescribers();
      setPrescripteurs(data);
      const data2 = await getListeExams();
      setExamensLabo(data2);
      const data3 = await getExaminationCategories();
      setCategories(data3);
      const data4 = await getSampleTypes();
      setTypeEchantillons(data4);
    };
    fetchMetaData();
  }, []);

  useEffect(() => {
    if (isOpen && patientCode) {
      const fetchLabCode = async () => {
        const code = await getPatientLabCode(patientCode);
        if (code) {
          setNumBilan(code);
        } else {
          setNumBilan(''); // Généré automatiquement
        }
      };
      fetchLabCode();
    }
  }, [isOpen, patientCode]);

  useEffect(() => {
    if (numFacture.length >= 2) {
      searchInvoices(numFacture);
    } else {
      setInvoiceSuggestions([]);
    }
  }, [numFacture]);

  const searchInvoices = async (searchQuery: string) => {
    try {
      const response = await authenticatedFetch(`/search_invoices.php?q=${searchQuery}`);
      if (!response.ok) throw new Error('Erreur lors de la recherche des factures');
      const data = await response.json();
      setInvoiceSuggestions(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    }
  };

  const handleInvoiceSelect = async (invoice: Invoice) => {
    if (invoice.prescripteur) {
      setPrescripteur(prescripteurs.find(p => p.designation === invoice.prescripteur)?.id || '');
    }
    setNumFacture(invoice.id);
    setInvoiceSuggestions([]); // Clear suggestions after selection

    try {
      setIsInvoiceChecking(true);
      setError(null);

      const bilanExists = await checkBilanExists(invoice.id);
      if (bilanExists) {
        setError("Un bilan existe déjà pour cette facture.");
        setDynamicRows([]);
        return;
      }

      const services = await getInvoiceServices(invoice.id);
      const rows: DynamicRow[] = services.map((s, index) => ({
        id: Date.now().toString() + index,
        examen_facture: s.designation,
        examen_technique: '',
        valeurs_usuelle: '',
        resultat: '',
        isFromInvoice: true
      }));
      setDynamicRows(rows);
    } catch (err) {
      setError("Erreur lors de la récupération des informations de la facture.");
      console.error(err);
    } finally {
      setIsInvoiceChecking(false);
    }
  };

  const handleAddRow = () => {
    setDynamicRows([...dynamicRows, {
      id: Date.now().toString(),
      examen_facture: '',
      examen_technique: '',
      valeurs_usuelle: '',
      resultat: '',
      isFromInvoice: false
    }]);
  };

  const handleRowChange = (index: number, field: keyof DynamicRow, value: string) => {
    const newRows = [...dynamicRows];
    newRows[index] = { ...newRows[index], [field]: value };

    if (field === 'examen_technique') {
      const exam = examensLabo.find(e => e.libelle === value);
      if (exam && exam.valeur_usuel) {
        newRows[index].valeurs_usuelle = exam.valeur_usuel;
      } else {
        newRows[index].valeurs_usuelle = '';
      }
    }

    setDynamicRows(newRows);
  };

  const handleDeleteRow = (index: number) => {
    const newRows = [...dynamicRows];
    newRows.splice(index, 1);
    setDynamicRows(newRows);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {

      // Validate required fields
      if (!numFacture || !prescripteur) {
        setError("Veuillez remplir tous les champs obligatoires");
        return;
      }

      if (dynamicRows.length === 0) {
        setError("Le tableau des examens ne peut pas être vide (Vérifiez la facture ou ajoutez un examen).");
        return;
      }

      // Create bilan
      const data = {
        num_facture: numFacture,
        code_labo: !numBilan ? null : numBilan,
        code_patient: patientCode,
        prescripteur_id: prescripteur,
        categorie_id: selectedCategories,
        type_echantillon_id: selectedEchantillons,
        examen: 'Bilan de laboratoire',
        resultat: '',
        details: dynamicRows
      };
      // console.log(JSON.stringify(data));

      const bilan = await createBilan(data);
      console.log(bilan);

      onClose();
      setNumFacture('');
      setNumBilan('');
      setPrescripteur('');
      setDynamicRows([]);
      setSelectedCategories([]);
      setSelectedEchantillons([]);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    }
  };

  const cancelBilan = () => {
    setNumFacture('');
    setNumBilan('');
    setPrescripteur('');
    setSelectedCategories([]);
    setSelectedEchantillons([]);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" data-testid="bilan-modal">
      <div className="bg-white rounded-lg w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col">
        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-900" data-testid="modal-title">NOUVEAU BILAN</h2>
            <button
              data-testid="close-modal-button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500 transition-colors"
            >
              <X className="w-7 h-7" />
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700" data-testid="error-message">
              {error}
            </div>
          )}

          <p className="text-lg text-gray-700" data-testid="patient-info">
            Patient: {patientName} - {patientAge} {patientAgeUnit} - {patientSexe === 'H' ? 'Homme' : 'Femme'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-6" data-testid="bilan-form">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="relative">
                <label htmlFor="numFacture" className="block text-sm font-medium text-gray-700">
                  N° Facture <span className='text-red-500'>*</span>
                </label>
                <input
                  data-testid="invoice-number-input"
                  type="text"
                  id="numFacture"
                  value={numFacture}
                  onChange={(e) => setNumFacture(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-200 focus:border-blue-500 outline-none transition"
                  required
                  autoComplete='off'
                />
                {invoiceSuggestions.length > 0 && (
                  <div data-testid="invoice-suggestions" className="absolute z-[1000] w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                    {invoiceSuggestions.map((invoice) => (
                      <button
                        key={invoice.id_fac}
                        type="button"
                        data-testid={`invoice-suggestion-${invoice.id}`}
                        onClick={() => handleInvoiceSelect(invoice)}
                        className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:outline-none"
                      >
                        {invoice.id}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="numBilan" className="block text-sm font-medium text-gray-700">
                  Code Labo
                </label>
                <input
                  data-testid="lab-code-input"
                  type="text"
                  id="numBilan"
                  value={numBilan || 'Généré automatiquement (Nouveau)'}
                  readOnly
                  disabled
                  title="Ce code est unique à chaque patient. Il est généré automatiquement lors du premier bilan et réutilisé ensuite."
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-100 text-gray-500 cursor-not-allowed outline-none transition"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Catégorie
                </label>
                <div className="w-full px-4 py-3 rounded-lg border border-gray-300 max-h-32 overflow-y-auto space-y-2 bg-white">
                  {categories.map((cat) => (
                    <label key={cat.id} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        value={cat.id}
                        checked={selectedCategories.includes(cat.id.toString())}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCategories([...selectedCategories, cat.id.toString()]);
                          } else {
                            setSelectedCategories(selectedCategories.filter(id => id !== cat.id.toString()));
                          }
                        }}
                        className="rounded text-[#464E77] focus:ring-[#464E77] w-4 h-4 cursor-pointer"
                      />
                      <span className="text-sm text-gray-700">{cat.designation.toUpperCase()}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="prescripteur" className="block text-sm font-medium text-gray-700 mb-1">
                  Prescripteur <span className=' text-red-500'>*</span>
                </label>
                <select
                  id="prescripteur"
                  value={prescripteur}
                  onChange={(e) => setPrescripteur(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#464E77] focus:border-[#464E77] outline-none"
                  required
                  data-testid="prescripteur-select"
                >
                  <option value="">Sélectionner...</option>
                  {prescripteurs.map((prescripteur) => (
                    <option key={prescripteur.id} value={prescripteur.id}>
                      {prescripteur.designation.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nature échantillon
                </label>
                <div className="w-full px-4 py-3 rounded-lg border border-gray-300 max-h-32 overflow-y-auto space-y-2 bg-white">
                  {typeEchantillons.map((echantillon) => (
                    <label key={echantillon.id} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        value={echantillon.id}
                        checked={selectedEchantillons.includes(echantillon.id.toString())}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedEchantillons([...selectedEchantillons, echantillon.id.toString()]);
                          } else {
                            setSelectedEchantillons(selectedEchantillons.filter(id => id !== echantillon.id.toString()));
                          }
                        }}
                        className="rounded text-[#464E77] focus:ring-[#464E77] w-4 h-4 cursor-pointer"
                      />
                      <span className="text-sm text-gray-700">{echantillon.designation.toUpperCase()}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {isInvoiceChecking ? (
              <div className="py-4 text-center text-sm text-gray-500">
                Vérification de la facture et chargement des examens...
              </div>
            ) : dynamicRows.length > 0 && (
              <div className="mt-8 border-t pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Résultats des Examens</h3>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors shadow-sm"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Ajouter un examen technique
                  </button>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-[#464E77] text-white">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Provenance / Facturé</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider w-1/4">Examen Technique</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider w-1/5">Valeurs usuelles</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider w-1/4">Résultat</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider">Action</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {dynamicRows.map((row, index) => (
                        <tr key={row.id} className={row.isFromInvoice ? "bg-blue-50/20" : "hover:bg-gray-50"}>
                          <td className="px-3 py-3 align-top">
                            {row.isFromInvoice ? (
                              <div className="text-sm font-medium text-gray-900 mt-2">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 mr-2 uppercase tracking-wide">Caisse</span>
                                {extraireCode(row.examen_facture)}
                              </div>
                            ) : (
                              <span className="text-gray-400 italic text-sm mt-2 block">Ajout technique...</span>
                            )}
                          </td>
                          <td className="px-3 py-3 align-top">
                            {row.isFromInvoice ? (
                              <select
                                value={row.examen_technique || ''}
                                onChange={(e) => handleRowChange(index, 'examen_technique', e.target.value)}
                                className="w-full text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-100 focus:border-blue-500 h-10 px-2 outline-none"
                              >
                                <option value="">Sélectionner (optionnel)...</option>
                                {examensLabo.map((e) => (
                                  <option key={e.id} value={e.libelle}>{e.libelle}</option>
                                ))}
                              </select>
                            ) : (
                              <select
                                value={row.examen_technique || ''}
                                onChange={(e) => handleRowChange(index, 'examen_technique', e.target.value)}
                                className="w-full text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-100 focus:border-blue-500 h-10 px-2 outline-none"
                                required
                              >
                                <option value="">Sélectionner...</option>
                                {examensLabo.map((e) => (
                                  <option key={e.id} value={e.libelle}>{e.libelle}</option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="px-3 py-3 align-top">
                            <input
                              type="text"
                              value={row.valeurs_usuelle || ''}
                              onChange={(e) => handleRowChange(index, 'valeurs_usuelle', e.target.value)}
                              className="w-full text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-100 focus:border-blue-500 h-10 px-3 outline-none"
                              placeholder="Ex: 0 - 5"
                            />
                          </td>
                          <td className="px-3 py-3 align-top">
                            <input
                              type="text"
                              value={row.resultat || ''}
                              onChange={(e) => handleRowChange(index, 'resultat', e.target.value)}
                              className="w-full text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-bold h-10 px-3 outline-none"
                              placeholder="Valeur (Optionnelle)"
                            />
                          </td>
                          <td className="px-3 py-3 text-center align-top">
                            {!row.isFromInvoice ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(index)}
                                className="text-red-500 hover:text-red-700 bg-red-50 p-2 rounded-md hover:bg-red-100 transition mt-0.5"
                                title="Supprimer cet examen technique"
                              >
                                <X className="w-5 h-5 mx-auto" />
                              </button>
                            ) : (
                              <span className="text-gray-300 block mt-2" title="Examen de caisse (figé)">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="sticky bottom-0 bg-white pt-6 mt-auto">
              <div className="flex space-x-4">
                <button
                  type="button"
                  data-testid="cancel-button"
                  onClick={cancelBilan}
                  className="flex-1 bg-red-500 text-white px-4 py-3 rounded-md hover:bg-red-600 transition-colors h-12"
                >
                  ANNULER
                </button>
                <button
                  type="submit"
                  data-testid="submit-button"
                  className="flex-1 bg-[#464E77] text-white px-4 py-3 rounded-md hover:bg-[#363c5d] transition-colors h-12"
                >
                  ENREGISTRER LE BILAN
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default NewBilanModal;