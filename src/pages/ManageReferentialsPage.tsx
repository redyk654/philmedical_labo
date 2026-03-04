import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Search, AlertCircle, Save, X } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.tsx';
import {
    getListeExams, createListeExam, updateListeExam, deleteListeExam, ListeExams,
    getExaminationCategories, createExaminationCategory, updateExaminationCategory, deleteExaminationCategory, CategorieExamen,
    getPrescribers, createPrescriber, updatePrescriber, deletePrescriber, Prescripteur,
    getSampleTypes, createSampleType, updateSampleType, deleteSampleType
} from '../services/api.tsx';
import { ConfigItem } from '../services/api.tsx';

type Tab = 'exams' | 'categories' | 'prescribers' | 'samples';

const ManageReferentialsPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('exams');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Data states
    const [exams, setExams] = useState<ListeExams[]>([]);
    const [categories, setCategories] = useState<CategorieExamen[]>([]);
    const [prescribers, setPrescribers] = useState<Prescripteur[]>([]);
    const [samples, setSamples] = useState<ConfigItem[]>([]);

    const [searchTerm, setSearchTerm] = useState('');

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentItemId, setCurrentItemId] = useState<string | null>(null);

    // Form states
    const [designation, setDesignation] = useState('');
    const [valeursUsuelles, setValeursUsuelles] = useState('');

    // Delete confirmation
    const [deleteConfirmation, setDeleteConfirmation] = useState<{ id: string, type: Tab } | null>(null);

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            if (activeTab === 'exams') {
                const data = await getListeExams();
                setExams(data);
            } else if (activeTab === 'categories') {
                const data = await getExaminationCategories();
                setCategories(data);
            } else if (activeTab === 'prescribers') {
                const data = await getPrescribers();
                setPrescribers(data);
            } else if (activeTab === 'samples') {
                const data = await getSampleTypes();
                setSamples(data);
            }
        } catch (err) {
            setError("Erreur lors du chargement des données.");
        } finally {
            setIsLoading(false);
        }
    };

    const getFilteredData = () => {
        const term = searchTerm.toLowerCase();
        switch (activeTab) {
            case 'exams':
                return exams.filter(e => e.libelle.toLowerCase().includes(term));
            case 'categories':
                return categories.filter(c => c.designation.toLowerCase().includes(term));
            case 'prescribers':
                return prescribers.filter(p => p.designation.toLowerCase().includes(term));
            case 'samples':
                return samples.filter(s => s.designation.toLowerCase().includes(term));
            default:
                return [];
        }
    };

    const openModal = (item?: any) => {
        if (item) {
            setIsEditing(true);
            setCurrentItemId(item.id);
            if (activeTab === 'exams') {
                setDesignation(item.libelle);
                setValeursUsuelles(item.valeur_usuel || '');
            } else {
                setDesignation(item.designation);
            }
        } else {
            setIsEditing(false);
            setCurrentItemId(null);
            setDesignation('');
            setValeursUsuelles('');
        }
        setError(null);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setDesignation('');
        setValeursUsuelles('');
        setCurrentItemId(null);
        setError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!designation.trim()) {
            setError("La désignation est requise.");
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            if (activeTab === 'exams') {
                if (isEditing && currentItemId) {
                    await updateListeExam(currentItemId, { libelle: designation, valeur_usuel: valeursUsuelles });
                } else {
                    await createListeExam({ libelle: designation, valeur_usuel: valeursUsuelles });
                }
            } else if (activeTab === 'categories') {
                if (isEditing && currentItemId) {
                    await updateExaminationCategory(currentItemId, designation);
                } else {
                    await createExaminationCategory(designation);
                }
            } else if (activeTab === 'prescribers') {
                if (isEditing && currentItemId) {
                    await updatePrescriber(currentItemId, designation);
                } else {
                    await createPrescriber(designation);
                }
            } else if (activeTab === 'samples') {
                if (isEditing && currentItemId) {
                    await updateSampleType(currentItemId, designation);
                } else {
                    await createSampleType(designation);
                }
            }
            closeModal();
            await fetchData();
        } catch (err) {
            setError("Erreur lors de l'enregistrement de l'élément.");
        } finally {
            setIsLoading(false);
        }
    };

    const confirmDelete = (id: string) => {
        setDeleteConfirmation({ id, type: activeTab });
    };

    const handleDelete = async () => {
        if (!deleteConfirmation) return;

        setIsLoading(true);
        setError(null);
        try {
            if (deleteConfirmation.type === 'exams') {
                await deleteListeExam(deleteConfirmation.id);
            } else if (deleteConfirmation.type === 'categories') {
                await deleteExaminationCategory(deleteConfirmation.id);
            } else if (deleteConfirmation.type === 'prescribers') {
                await deletePrescriber(deleteConfirmation.id);
            } else if (deleteConfirmation.type === 'samples') {
                await deleteSampleType(deleteConfirmation.id);
            }
            await fetchData();
        } catch (err) {
            setError("Erreur lors de la suppression de l'élément.");
        } finally {
            setIsLoading(false);
            setDeleteConfirmation(null);
        }
    };

    const getTabLabel = (tab: Tab) => {
        switch (tab) {
            case 'exams': return 'Examens Techniques';
            case 'categories': return 'Catégories d\'Examen';
            case 'prescribers': return 'Prescripteurs (Médecins)';
            case 'samples': return 'Natures d\'Échantillon';
        }
    };

    const renderTable = () => {
        const data = getFilteredData();

        return (
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    {activeTab === 'exams' ? 'Libellé Examen' : 'Désignation'}
                                </th>
                                {activeTab === 'exams' && (
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Valeurs Usuelles par Défaut
                                    </th>
                                )}
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-32">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {data.map((item: any) => (
                                <tr key={item.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {activeTab === 'exams' ? item.libelle : item.designation}
                                    </td>
                                    {activeTab === 'exams' && (
                                        <td className="px-6 py-4 text-sm text-gray-500 whitespace-pre-line">
                                            {item.valeur_usuel || '-'}
                                        </td>
                                    )}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                                        <button
                                            onClick={() => openModal(item)}
                                            className="text-blue-600 hover:text-blue-900 mr-4 transition"
                                            title="Modifier"
                                        >
                                            <Pencil className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={() => confirmDelete(item.id)}
                                            className="text-red-500 hover:text-red-700 transition"
                                            title="Supprimer"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {data.length === 0 && !isLoading && (
                                <tr>
                                    <td colSpan={activeTab === 'exams' ? 3 : 2} className="px-6 py-8 text-center text-gray-500">
                                        Aucun élément trouvé.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900 uppercase">Paramètres & Référentiels Labo</h1>
            </div>

            {error && !isModalOpen && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center text-red-700">
                    <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            {/* Tabs */}
            <div className="flex space-x-1 bg-white border-b border-gray-200 p-2 rounded-t-lg">
                {(['exams', 'categories', 'prescribers', 'samples'] as Tab[]).map((tab) => (
                    <button
                        key={tab}
                        onClick={() => { setActiveTab(tab); setSearchTerm(''); }}
                        className={`
              px-4 py-2.5 text-sm font-medium rounded-md transition-colors
              ${activeTab === tab
                                ? 'bg-[#464E77] text-white'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}
            `}
                    >
                        {getTabLabel(tab)}
                    </button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <input
                        type="text"
                        placeholder="Rechercher..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-[#464E77] focus:border-[#464E77]"
                    />
                    <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                </div>
                <button
                    onClick={() => openModal()}
                    className="inline-flex items-center px-4 py-2 bg-[#464E77] text-white rounded-md hover:bg-[#363c5d] transition whitespace-nowrap text-sm font-medium"
                >
                    <Plus className="w-5 h-5 mr-2" />
                    Ajouter
                </button>
            </div>

            {/* Table */}
            {renderTable()}

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg w-full max-w-lg shadow-xl">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100">
                            <h3 className="text-xl font-bold text-gray-900">
                                {isEditing ? 'Modifier ' : 'Créer '} {getTabLabel(activeTab)}
                            </h3>
                            <button onClick={closeModal} className="text-gray-400 hover:text-gray-500 transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="p-6 space-y-4">
                                {error && (
                                    <div className="bg-red-50 text-red-700 p-3 rounded-md text-sm border border-red-200">
                                        {error}
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        {activeTab === 'exams' ? 'Libellé Examen' : 'Désignation'} <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={designation}
                                        onChange={(e) => setDesignation(e.target.value)}
                                        className="w-full border-gray-300 border px-3 py-2 rounded-md focus:ring-[#464E77] focus:border-[#464E77]"
                                        placeholder="Entrez le nom"
                                    />
                                </div>

                                {activeTab === 'exams' && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Valeur usuelle par défaut
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={valeursUsuelles}
                                            onChange={(e) => setValeursUsuelles(e.target.value)}
                                            className="w-full border-gray-300 border px-3 py-2 rounded-md focus:ring-[#464E77] focus:border-[#464E77]"
                                            placeholder="Ex: 0.1 - 4.5"
                                        />
                                        <p className="mt-1 text-xs text-gray-500">Ces valeurs pourront toujours être modifiées ultérieurement patient par patient.</p>
                                    </div>
                                )}
                            </div>

                            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 rounded-b-lg">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition"
                                    disabled={isLoading}
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-[#464E77] text-white rounded-md hover:bg-[#363c5d] transition flex items-center"
                                    disabled={isLoading}
                                >
                                    {isLoading ? 'Enregistrement...' : (
                                        <>
                                            <Save className="w-4 h-4 mr-2" />
                                            Enregistrer
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                isOpen={deleteConfirmation !== null}
                message={`Êtes-vous sûr de vouloir supprimer cet élément ?`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteConfirmation(null)}
            />
        </div>
    );
};

export default ManageReferentialsPage;
