import { authenticatedFetch } from './auth.tsx';

export interface Patient {
  id: number;
  code: string;
  nom: string;
  sexe: string;
  age: number;
  age_unit: string;
  date_naissance: string;
  telephone: string;
  quartier?: string;
  profession?: string;
  situation_matrimoniale?: string;
}

export interface Invoice {
  id: string;
  numero: string;
}

export interface Bilan {
  id: number;
  prescripteur_id: number;
  num_facture: string;
  code_labo: string | null;
  code_patient: string;
  categorie_id: string | null;
  specific_condition_id: number | null;
  save_at: string;
  statut: 'Complété' | 'Incomplet';
}

export interface ConfigItem {
  id: string;
  designation: string;
}

export interface Examination {
  id: string;
  designation: string;
  contenu: string;
  categorie_id: string;
}

export interface ReferenceValue {
  id: string;
  designation_exam: string;
  id_exam: string;
  min_value: number;
  max_value: number | null;
  sexe: string | null;
  min_age: number | null;
  max_age: number | null;
  id_specific_condition: string | null;
  unite_id: string | null;
  unite?: {
    designation: string;
  };
  specific_condition?: {
    designation: string;
  };

}

export interface SpecificCondition {
  id: string;
  designation: string;
}

export interface Unit {
  id: string;
  designation: string;
}

export interface CategorieExamen {
  id: string;
  designation: string;
}

export interface Prescripteur {
  id: string;
  designation: string;
}

export interface NewReferenceValue {
  id_exam: string;
  min_value: number;
  max_value: number | null;
  sexe: string | null;
  min_age: number | null;
  max_age: number | null;
  id_specific_condition: string | null;
  unite_id: string | null;
}

export interface BilanDetail {
  id: string;
  designation_examen: string;
  resultat: string | null;
  commentaire: string | null;
  valeur_reference: string | null;
}

export interface BilanDetails {
  id: string;
  num_facture: string;
  code_labo: string;
  prescripteur_designation: string;
  categorie_designation: string;
  type_echantillon_designation: string;
  examen: string;
  resultat: string;
  resultat_json?: string;
  details?: any[];
  save_at: string;
  update_at: string;
}

export interface ListeExams {
  id: string;
  libelle: string;
  valeur_usuel?: string;
}

export interface ExamensLabo {
  id: string;
  designation: string;
  contenu?: string;
  categorie_id: string
}

export interface ListingItem {
  bilan_id: number;
  num_facture: string;
  code_labo: string;
  date_save: string;
  patient_nom: string;
  patient_code: string;
  prescripteur: string;
  examens_factures: string | null;
  examens_techniques: string | null;
}

export const searchPatients = async (searchTerm: string): Promise<Patient[]> => {
  try {
    const response = await authenticatedFetch(`/search_patients.php?q=${encodeURIComponent(searchTerm)}`);
    if (!response.ok) {
      throw new Error('Echec de la recherche des patients');
    }
    return response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Serveur indisponible');
  }
};

export const getPatientByCode = async (code: string): Promise<Patient> => {
  try {
    const response = await authenticatedFetch(`/get_patient.php?code=${encodeURIComponent(code)}`);
    if (!response.ok) {
      throw new Error('Echec de la recherche du patient');
    }
    return response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Serveur indisponible');
  }
};

export const updatePatient = async (code: string, patientData: Partial<Patient>): Promise<Patient> => {
  try {
    const response = await authenticatedFetch(`/update_patient.php`, {
      method: 'POST',
      body: JSON.stringify({
        code,
        ...patientData
      })
    });

    if (!response.ok) {
      throw new Error('Échec de la mise à jour du patient');
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Serveur indisponible');
  }
};

export const getPatientBilansByCode = async (code: string): Promise<Bilan[]> => {
  try {
    const response = await authenticatedFetch(`/get_patient_bilans_by_code.php?code=${encodeURIComponent(code)}`);
    if (!response.ok) {
      throw new Error('Failed to fetch patient bilans');
    }
    return response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('An unexpected error occurred');
  }
};

// ConfigurationPage endpoints
const fetchConfigItems = async (endpoint: string): Promise<ConfigItem[]> => {
  const response = await authenticatedFetch(endpoint);
  if (!response.ok) {
    throw new Error('Failed to fetch items');
  }
  return response.json();
};

const createConfigItem = async (endpoint: string, designation: string): Promise<ConfigItem> => {
  const response = await authenticatedFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify({ designation })
  });
  if (!response.ok) {
    throw new Error('Failed to create item');
  }
  return response.json();
};

const updateConfigItem = async (endpoint: string, id: string, designation: string): Promise<ConfigItem> => {
  const response = await authenticatedFetch(`${endpoint}?id=${id}`, {
    method: 'PUT',
    body: JSON.stringify({ designation })
  });
  if (!response.ok) {
    throw new Error('Failed to update item');
  }
  return response.json();
};

const deleteConfigItem = async (endpoint: string, id: string): Promise<void> => {
  const response = await authenticatedFetch(`${endpoint}?id=${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    throw new Error('Failed to delete item');
  }
};

// Units
export const getUnits = () => fetchConfigItems('/units.php');
export const createUnit = (designation: string) => createConfigItem('/units.php', designation);
export const updateUnit = (id: string, designation: string) => updateConfigItem('/units.php', id, designation);
export const deleteUnit = (id: string) => deleteConfigItem('/units.php', id);

// Sample Types
export const getSampleTypes = () => fetchConfigItems('/type_echantillon.php');
export const createSampleType = (designation: string) => createConfigItem('/type_echantillon.php', designation);
export const updateSampleType = (id: string, designation: string) => updateConfigItem('/type_echantillon.php', id, designation);
export const deleteSampleType = (id: string) => deleteConfigItem('/type_echantillon.php', id);

// Hospital Services
export const getHospitalServices = () => fetchConfigItems('/hospital_services.php');
export const createHospitalService = (designation: string) => createConfigItem('/hospital_services.php', designation);
export const updateHospitalService = (id: string, designation: string) => updateConfigItem('/hospital_services.php', id, designation);
export const deleteHospitalService = (id: string) => deleteConfigItem('/hospital_services.php', id);



// Get all examinations
export const getExaminations = async (): Promise<Examination[]> => {
  const response = await authenticatedFetch('/examinations.php');
  if (!response.ok) {
    throw new Error('Echec de la récupération des examens');
  }
  return response.json();
};

// Get reference values for an examination
export const getReferenceValues = async (examId: string): Promise<ReferenceValue[]> => {
  const response = await authenticatedFetch(`/reference_values.php?exam_id=${examId}`);
  if (!response.ok) {
    throw new Error('Echec de la récupération des valeurs de référence');
  }
  return response.json();
};

// Get all specific conditions
export const getSpecificConditions = async (): Promise<SpecificCondition[]> => {
  const response = await authenticatedFetch('/specific_conditions.php');
  if (!response.ok) {
    throw new Error('Echec de la récupération des conditions spécifiques');
  }
  return response.json();
};

// Create a new specific condition
export const createSpecificCondition = async (designation: string): Promise<SpecificCondition> => {
  const response = await authenticatedFetch('/specific_conditions.php', {
    method: 'POST',
    body: JSON.stringify({ designation })
  });
  if (!response.ok) {
    throw new Error('Echec de la création de la condition spécifique');
  }
  return response.json();
};

// Create a new reference value
export const createReferenceValue = async (referenceValue: NewReferenceValue): Promise<ReferenceValue> => {
  const response = await authenticatedFetch('/reference_values.php', {
    method: 'POST',
    body: JSON.stringify(referenceValue)
  });
  if (!response.ok) {
    throw new Error('Echec de la création de la valeur de référence');
  }
  return response.json();
};

// Delete a reference value
export const deleteReferenceValue = async (id: string): Promise<void> => {
  const response = await authenticatedFetch(`/reference_values.php?id=${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    throw new Error('Echec de la suppression de la valeur de référence');
  }
};

// Get all examination categories
export const getExaminationCategories = async (): Promise<CategorieExamen[]> => {
  const response = await authenticatedFetch('/categories_examens.php');
  if (!response.ok) {
    throw new Error('Echec de la récupération des catégories d\'examen');
  }
  return response.json();
}

export const createExaminationCategory = (designation: string) => createConfigItem('/categories_examens.php', designation);
export const updateExaminationCategory = (id: string, designation: string) => updateConfigItem('/categories_examens.php', id, designation);
export const deleteExaminationCategory = (id: string) => deleteConfigItem('/categories_examens.php', id);

// Get all prescribers
export const getPrescribers = async (): Promise<Prescripteur[]> => {
  const response = await authenticatedFetch('/prescripteurs.php');
  if (!response.ok) {
    throw new Error('Failed to fetch prescribers');
  }
  return response.json();
}

export const createPrescriber = (designation: string) => createConfigItem('/prescripteurs.php', designation);
export const updatePrescriber = (id: string, designation: string) => updateConfigItem('/prescripteurs.php', id, designation);
export const deletePrescriber = (id: string) => deleteConfigItem('/prescripteurs.php', id);


// Check if invoice exists
export const checkInvoice = async (invoiceNumber: string, patientCode: string): Promise<boolean> => {
  const response = await authenticatedFetch(`/check_invoice.php?numero=${invoiceNumber}`);
  if (!response.ok) {
    throw new Error('Failed to check invoice');
  }
  const data = await response.json();
  return data.exists;
};

// Check if bilan exists for invoice
export const checkBilanExists = async (invoiceNumber: string): Promise<boolean> => {
  const response = await authenticatedFetch(`/check_bilan.php?invoice=${invoiceNumber}`);
  if (!response.ok) {
    throw new Error('Failed to check bilan');
  }
  const data = await response.json();
  return data.exists;
};

export const getListeExams = async (): Promise<ListeExams[]> => {
  const response = await authenticatedFetch('/liste_exams.php');

  if (!response.ok) {
    throw new Error('Echec de la recherche de la liste des examens')
  }

  return response.json()
}

export const createListeExam = async (data: Partial<ListeExams>): Promise<ListeExams> => {
  const response = await authenticatedFetch('/liste_exams.php', {
    method: 'POST',
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Echec de la creation de lexamen');
  return response.json();
};

export const updateListeExam = async (id: string, data: Partial<ListeExams>): Promise<ListeExams> => {
  const response = await authenticatedFetch(`/liste_exams.php?id=${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Echec de la modification de lexamen');
  return response.json();
};

export const deleteListeExam = async (id: string): Promise<void> => {
  const response = await authenticatedFetch(`/liste_exams.php?id=${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) throw new Error('Echec de la suppression de lexamen');
};

export const getExamensLabo = async (): Promise<ExamensLabo[]> => {
  const response = await authenticatedFetch('/examens.php');

  if (!response.ok) {
    throw new Error('Echec de la recherche des examens')
  }

  return response.json()
}

// Create new bilan
export const createBilan = async (data): Promise<Bilan> => {
  const response = await authenticatedFetch('/create_bilan.php', {
    method: 'POST',
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    throw new Error('Failed to create bilan');
  }

  return response.json();
};

// Get bilan details
export const getBilanDetails = async (id: number): Promise<BilanDetails> => {
  const response = await authenticatedFetch(`/get_bilan_details.php?bilan_id=${id}`);
  if (!response.ok) {
    throw new Error('Failed to fetch bilan details');
  }
  return response.json();
};

// Update examination result
export const updateExaminationResult = async (
  examinationId: string,
  result: string | any[],
): Promise<void> => {
  const response = await authenticatedFetch('/update_examination_result.php', {
    method: 'POST',
    body: JSON.stringify({
      examination_id: examinationId,
      result
    })
  });

  if (!response.ok) {
    throw new Error('Failed to update examination result');
  }
};

export const getListingBilans = async (startDate: string, endDate: string): Promise<ListingItem[]> => {
  const response = await authenticatedFetch(
    `/get_listing_bilans.php?start_date=${startDate}&end_date=${endDate}`
  );
  if (!response.ok) {
    throw new Error('Failed to fetch listing data');
  }
  return response.json();
};

export const createExamination = async (examination: Partial<Examination>): Promise<Examination> => {
  const response = await authenticatedFetch('/manage_examinations.php', {
    method: 'POST',
    body: JSON.stringify(examination)
  });
  if (!response.ok) {
    throw new Error('Failed to create examination');
  }
  return response.json();
};

export const updateExamination = async (id: string, examination: Partial<Examination>): Promise<Examination> => {
  const response = await authenticatedFetch(`/manage_examinations.php?id=${id}`, {
    method: 'PUT',
    body: JSON.stringify(examination)
  });
  if (!response.ok) {
    throw new Error('Failed to update examination');
  }
  return response.json();
};

export const deleteExamination = async (id: string): Promise<void> => {
  const response = await authenticatedFetch(`/manage_examinations.php?id=${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    throw new Error('Failed to delete examination');
  }
};

// Get invoice services from historical
export const generateInvoiceDetails = (invoiceServices: any[]) => {
  return invoiceServices.map(service => ({
    id: service.id_ser,
    designation: service.designation_s,
    price: service.montant,
  }));
};

export const getPatientLabCode = async (code_patient: string): Promise<string | null> => {
  const response = await authenticatedFetch(`/get_patient_lab_code.php?code_patient=${code_patient}`);
  if (!response.ok) return null;
  const data = await response.json();
  return data.code_labo;
};

export const getInvoiceServices = async (numFacture: string): Promise<{ designation: string }[]> => {
  const response = await authenticatedFetch(`/get_invoice_services.php?num_facture=${numFacture}`);
  if (!response.ok) {
    throw new Error('Failed to fetch invoice services');
  }
  return response.json();
};