import React, { useState, useEffect, useRef } from 'react';
import { X, Save, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useReactToPrint } from 'react-to-print';
import { getBilanDetails, BilanDetails, updateExaminationResult, ListeExams, getListeExams, getInvoiceServices, ExamensLabo, getExamensLabo } from '../services/api.tsx';
import { Plus } from 'lucide-react';
import { afficherAge, afficherSexe, formatDate, convertDateShort, extraireCode } from '../services/function.tsx';
import EnteteHopital from './EnteteHdj.tsx';
import EnteteHdm from './EnteteHdm.tsx';

interface BilanDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bilanId: number;
  patientName: string;
  patientAge: number;
  patientAgeUnit: string;
  patientSexe: string;
}

const BilanDetailsModal: React.FC<BilanDetailsModalProps> = ({
  isOpen,
  onClose,
  bilanId,
  patientName,
  patientAge,
  patientAgeUnit,
  patientSexe
}) => {
  const [bilanDetails, setBilanDetails] = useState<BilanDetails | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resultFetched, setResultFetched] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dynamic table states
  const [dynamicRows, setDynamicRows] = useState<any[]>([]);
  const [invoiceServices, setInvoiceServices] = useState<{ designation: string }[]>([]);
  const [listeExams, setListeExams] = useState<ListeExams[]>([]);

  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && bilanId) {
      fetchBilanDetails();
    }
  }, [isOpen, bilanId]);

  const fetchBilanDetails = async () => {
    try {
      setIsLoading(true);
      const details = await getBilanDetails(bilanId);
      setBilanDetails(details);

      if (details.details && details.details.length > 0) {
        setDynamicRows(details.details);
      } else {
        // Init empty table if none exists
        setDynamicRows([]);
      }

      // Fetch reference data
      try {
        const [services, exams] = await Promise.all([
          getInvoiceServices(details.num_facture).catch(() => []),
          getListeExams().catch(() => [])
        ]);
        setInvoiceServices(services);
        setListeExams(exams);
      } catch (e) {
        console.error("Error fetching related data", e);
      }

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddRow = () => {
    setDynamicRows([...dynamicRows, {
      examen_facture: '',
      examen_technique: '',
      valeurs_usuelle: '',
      resultat: ''
    }]);
  };

  const handleRowChange = (index: number, field: string, value: string) => {
    const newRows = [...dynamicRows];
    newRows[index][field] = value;

    if (field === 'examen_technique') {
      const exam = listeExams.find(e => e.libelle === value);
      if (exam && exam.valeur_usuel) {
        newRows[index].valeurs_usuelle = exam.valeur_usuel;
      }
    }

    setDynamicRows(newRows);
  };

  const handleDeleteRow = (index: number) => {
    const newRows = [...dynamicRows];
    newRows.splice(index, 1);
    setDynamicRows(newRows);
  };

  const handleSaveResult = async () => {
    try {
      if (bilanDetails) {
        await updateExaminationResult(
          bilanDetails.id,
          dynamicRows
        );
        setSuccessMessage('Modifications enregistrées avec succès');
        setTimeout(() => {
          setSuccessMessage('')
        }, 2000);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Bilan - ${bilanId} -${bilanDetails?.categorie_designation} `,
    onAfterPrint: () => {
      handleSaveResult();
      onClose();
    }
  });

  if (!isOpen) return null;

  // Calcul du contenu du QRCode
  const qrCodeData = bilanDetails ? `Code Labo: ${bilanDetails.code_labo}
Facture: ${bilanDetails.num_facture}
Examens facturés: ${dynamicRows.map(r => extraireCode(r.examen_facture)).filter(Boolean).join(', ')} ` : '';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-6xl mx-4 max-h-[100vh] h-[94vh] flex flex-col">
        {successMessage && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-700" data-testid="success-message">
            {successMessage}
          </div>
        )}
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900" data-testid="bilan-title">{bilanDetails?.examen}</h2>
            <div className="flex space-x-2">
              <button
                onClick={() => handlePrint()}
                className="text-[#464E77] hover:text-[#363c5d] transition-colors flex items-center"
              >
                <Printer className="w-6 h-6 mr-1" />
                Imprimer
              </button>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-500 transition-colors"
                title='Fermer'
              >
                <X className="w-8 h-8" />
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-red-700" data-testid="error-message">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-gray-600">Chargement...</div>
            </div>
          ) : bilanDetails ? (
            <>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Patient</h3>
                      <p className="mt-1" data-testid="patient-info">
                        {patientName} - {afficherAge(patientAge, patientAgeUnit)} - {afficherSexe(patientSexe)}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Catégorie / Code Labo</h3>
                      <p className="mt-1">{bilanDetails.categorie_designation || 'Non définie'} - <span className="font-semibold text-[#464E77]">{bilanDetails.code_labo}</span></p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Prescripteur</h3>
                      <p className="mt-1" data-testid="prescripteur-info">{bilanDetails.prescripteur_designation}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Nature échantillon</h3>
                      <p className="mt-1" data-testid="echantillon-info">{bilanDetails.type_echantillon_designation || 'N/A'}</p>
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">Résultats</h3>
                    <button
                      onClick={handleAddRow}
                      className="inline-flex items-center px-3 py-1 bg-green-600 text-white text-sm rounded-md hover:bg-green-700"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Ajouter un examen technique
                    </button>
                  </div>


                  <div className="overflow-x-auto border border-gray-300 rounded-md">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Examen acturé</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Examen technique</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Valeurs usuelles</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Résultat</th>
                          <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase">Action</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {dynamicRows.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-4 text-center text-sm text-gray-500">
                              Aucun examen technique saisi. Veuillez ajouter une ligne.
                            </td>
                          </tr>
                        ) : dynamicRows.map((row, index) => (
                          <tr key={index}>
                            <td className="px-2 py-2">
                              {row.examen_facture ? (
                                <div className="text-sm font-medium text-gray-900 mt-2">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 mr-2 uppercase tracking-wide">Caisse</span>
                                  {extraireCode(row.examen_facture)}
                                </div>
                              ) : (
                                <span className="text-gray-400 italic text-sm mt-2 block">Ajout technique...</span>
                              )}
                            </td>
                            <td className="px-2 py-2">
                              <select
                                value={row.examen_technique || ''}
                                onChange={(e) => handleRowChange(index, 'examen_technique', e.target.value)}
                                className="w-full text-sm border-gray-300 rounded-md focus:ring-[#464E77]"
                              >
                                <option value="">Sélectionner...</option>
                                {listeExams.map((e) => (
                                  <option key={e.id} value={e.libelle}>{e.libelle}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-2 py-2">
                              <textarea
                                value={row.valeurs_usuelle || ''}
                                onChange={(e) => handleRowChange(index, 'valeurs_usuelle', e.target.value)}
                                rows={2}
                                className="w-full text-sm border-gray-300 rounded-md focus:ring-[#464E77]"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <textarea
                                value={row.resultat || ''}
                                onChange={(e) => handleRowChange(index, 'resultat', e.target.value)}
                                rows={2}
                                className="w-full text-sm border-gray-300 rounded-md focus:ring-[#464E77] font-semibold"
                              />
                            </td>
                            <td className="px-2 py-2 text-center align-top">
                              {!row.examen_facture ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRow(index)}
                                  className="text-red-500 hover:text-red-700 bg-red-50 p-2 rounded-md hover:bg-red-100 transition mt-0.5 mx-auto inline-block"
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
                <div className='flex space-x-4'>
                  <button
                    type="button"
                    data-testid="cancel-button"
                    onClick={onClose}
                    className="flex-1 bg-red-500 text-white px-4 py-3 rounded-md hover:bg-red-600 transition-colors h-12"
                  >
                    ANNULER
                  </button>
                  <button
                    data-testid="save-button"
                    onClick={handleSaveResult}
                    className="flex-1 inline-flex justify-center items-center px-4 py-2 bg-[#464E77] 
                    text-white rounded-md hover:bg-[#363c5d] transition-colors"
                  >
                    <Save />
                    Enregistrer les modifications
                  </button>
                </div>
              </div>

              {/* Printable content - hidden in normal view */}
              <div className="hidden">
                <div ref={printRef} className="p-6 bg-white">
                  {/* Lab header */}
                  <div className="border-b-2 border-gray-800 pb-4 mb-2">
                    <EnteteHdm />
                  </div>

                  <h2 className="text-xl font-bold text-gray-900 mb-2 text-center">RÉSULTATS D'ANALYSES</h2>
                  {/* Patient information */}
                  <div className="mb-3 grid grid-cols-3 gap-4">
                    <div>
                      <h3 className="font-bold text-gray-800 mb-1">INFORMATIONS PATIENT</h3>
                      <p><span className="font-semibold">Nom:</span> {patientName}</p>
                      <p><span className="font-semibold">Âge:</span> {afficherAge(patientAge, patientAgeUnit)}</p>
                      <p><span className="font-semibold">Sexe:</span> {afficherSexe(patientSexe)}</p>
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800 mb-1">PRESCRIPTEUR</h3>
                      <p>{bilanDetails.prescripteur_designation}</p>
                      <p><span className="font-semibold">N° Facture:</span> {bilanDetails.num_facture}</p>
                      <p><span className="font-semibold">Code Labo:</span> {bilanDetails.code_labo}</p>
                    </div>
                    <div className="">
                      <QRCodeSVG value={qrCodeData} size={70} />
                      <p className="text-xs text-gray-500 mt-1">Scan pour vérification</p>
                    </div>
                  </div>
                  <div className='mb-3'>
                    <h2 className='font-bold text-gray-800 text-center capitalize'>{(bilanDetails.categorie_designation || 'Non définie').toUpperCase()}</h2>
                    <p><span className="font-semibold">{bilanDetails.examen || 'N/A'}</span></p>
                    <p><span className="font-semibold">Nature échantillon:</span> {bilanDetails.type_echantillon_designation || 'N/A'}</p>
                  </div>
                  {/* Examination results (Print only tabular) */}
                  <div className="mb-3">
                    <table className="min-w-full divide-y divide-gray-800 border-2 border-gray-800">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-2 py-2 text-left text-[14px] font-bold text-gray-800 border-r border-gray-800">Examen facturé</th>
                          <th className="px-2 py-2 text-left text-[14px] font-bold text-gray-800 border-r border-gray-800">Examen technique</th>
                          <th className="px-2 py-2 text-left text-[14px] font-bold text-gray-800 border-r border-gray-800">Valeurs usuelles</th>
                          <th className="px-2 py-2 text-left text-[14px] font-bold text-gray-800">Résultat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800 bg-white">
                        {dynamicRows.map((row, index) => (
                          <tr key={index}>
                            <td className="px-2 py-2 text-[14px] whitespace-pre-line border-r border-gray-800 align-top font-semibold">{extraireCode(row.examen_facture)}</td>
                            <td className="px-2 py-2 text-[14px] whitespace-pre-line border-r border-gray-800 align-top font-semibold">{row.examen_technique}</td>
                            <td className="px-2 py-2 text-[14px] whitespace-pre-line border-r border-gray-800 align-top">{row.valeurs_usuelle}</td>
                            <td className="px-2 py-2 text-[14px] whitespace-pre-line align-top font-bold">{row.resultat}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Footer with signature */}
                  <div className="mt-3 flex justify-between items-end">
                    <div>
                      <p className="font-semibold mb-1">Date: {formatDate(new Date())}</p>
                      <div className="mt-3 border-t border-gray-400 pt-1 w-48">
                        <p className="text-center text-sm text-gray-600">Signature du responsable</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="text-gray-600">Aucune donnée trouvée</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BilanDetailsModal;