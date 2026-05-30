import API_BASE_URL from '../config';

/**
 * Sends a confirmation email via the backend API.
 */
export const sendConfirmationEmail = async (email, details) => {
  const { name, doctorName, token, date } = details;
  
  const message = `Hello ${name}, \n\nYour appointment at Blackstone Hyaat Hospital has been successfully booked.\n\nDoctor: ${doctorName}\nDate: ${date}\nToken Number: ${token}\n\nYou will receive a notification when your turn is approaching. Thank you!`;
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        message
      }),
    });

    const data = await response.json();
    console.log('Email Send Result:', data);
    return data;
  } catch (error) {
    console.error('Error sending Email:', error);
    throw error;
  }
};

/**
 * Sends a cancellation email via the backend API.
 */
export const sendCancellationEmail = async (email, details) => {
  const { name, doctorName, date, token } = details;
  
  const message = `Hello ${name}, \n\nUnfortunately, due to an emergency, Doctor ${doctorName} is unavailable today. Your appointment on ${date} (Token Number: ${token}) has been cancelled and rescheduled. Please contact the hospital for further information.\n\nWe apologize for the inconvenience.`;
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        message
      }),
    });

    const data = await response.json();
    console.log('Cancellation Email Send Result:', data);
    return data;
  } catch (error) {
    console.error('Error sending Cancellation Email:', error);
    throw error;
  }
};

/**
 * Sends a prescription PDF via email.
 */
export const sendPrescriptionPDF = async (prescriptionData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/send-prescription-pdf`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(prescriptionData),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error sending Prescription PDF:', error);
    throw error;
  }
};
