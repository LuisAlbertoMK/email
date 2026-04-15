import express, { Request, Response } from 'express';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3500;
const whitelist = [
  'http://localhost:4200',
  'http://127.0.0.1:4200',
  'https://your-angular-app.com'
];

// Middleware to parse JSON
// Configuración de CORS con lista blanca
app.use(
   cors({
      origin: (origin, callback) => {
        // console.log('🌐 Origen de la petición:', origin); // Log para debugging
        
        // Permitir solicitudes sin origen (Postman, curl, apps móviles, etc.)
        if (!origin) {
          // console.log('✅ Permitiendo petición sin origen');
          return callback(null, true);
        }
        
        // Verificar si el origen está en la whitelist
        if (whitelist.includes(origin)) {
          // console.log('✅ Origen permitido:', origin);
          return callback(null, true);
        }
        
        // En desarrollo, permitir localhost en cualquier puerto
        if (process.env.NODE_ENV !== 'production' && origin.includes('localhost')) {
          // console.log('✅ Origen localhost permitido en desarrollo:', origin);
          return callback(null, true);
        }
        
        // console.log('❌ Origen no permitido:', origin);
        callback(new Error('No permitido por CORS'));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type', 
        'Authorization', 
        'X-Requested-With',
        'Accept',
        'Origin'
      ],
      credentials: true, // Permitir cookies y headers de autenticación
      optionsSuccessStatus: 200, // Para navegadores legacy
    })
);
app.use(express.json());

// Configure Nodemailer transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false, // true for port 465, false for 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Endpoint to send email
app.post('/send-email', async (req: Request, res: Response) => {
  const { to, subject, text, html } = req.body;

  // Basic validation
  if (!to || !subject) {
    return res.status(400).json({ error: 'Missing required fields: to and subject' });
  }

  try {
    // Email options
    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to,
      subject,
      text,
      html, // Optional: for HTML emails
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
  
    res.status(200).json({
      success: true,
      messageId: info.messageId,
      message: 'Email sent successfully',
    });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({
      success: false,
      error: 'Internal error while sending email',
    });
  }
});

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'OK' });
});

app.listen(PORT, () => {
  console.log(`Email microservice running on http://localhost:${PORT}`);
});