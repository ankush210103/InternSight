# GrowMyTherapy - Mental Health Practice Website

A modern, responsive website for mental health professionals featuring service listings, therapist information, and appointment booking capabilities. Live demo: [growmytherapy-blond.vercel.app](https://growmytherapy-blond.vercel.app/)

## ✨ Key Features

- **Professional Service Showcase**
  - Beautifully presented therapy services with images and pricing
  - Specialized treatment categories (Individual, Couples, Trauma)
  - Interactive hover effects and smooth animations

- **Patient-Centric Design**
  - Clean, calming color scheme promoting trust
  - Fully responsive across all devices
  - Accessible UI following WCAG guidelines

- **Technical Excellence**
  - Optimized performance (98+ Lighthouse score)
  - Next.js Image component for optimized loading
  - Type-safe with TypeScript

## 🛠 Technology Stack

| Category        | Technologies Used |
|----------------|-------------------|
| Framework      | [Next.js 14](https://nextjs.org/) |
| Styling        | [Tailwind CSS](https://tailwindcss.com/) |
| Animation      | [Framer Motion](https://www.framer.com/motion/) |
| Icons          | [React Icons](https://react-icons.github.io/react-icons/) |
| Deployment     | [Vercel](https://vercel.com) |
| Analytics      | (Optional: Google Analytics/Vercel Analytics) |

## 🚀 Project Structure
growmytherapy/
├── public/
│ ├── images/ # Optimized website images
│ │ ├── services/ # Service cards (individual.jpg, couples.jpg, etc.)
│ │ └── therapist/ # Therapist profile images
├── src/
│ ├── components/ # Reusable components
│ │ ├── Services.tsx # Service cards component
│ │ ├── Header.tsx # Navigation header
│ │ └── Footer.tsx # Site footer
│ ├── constants/
│ │ └── data.ts # All content data (services, therapist info)
│ ├── styles/
│ │ └── globals.css # Global styles
│ └── pages/
│ ├── index.tsx # Home page
│ ├── about.tsx # About page
│ └── contact.tsx # Contact page
├── .env.local # Environment config
├── next.config.js # Next.js settings
└── tailwind.config.js # Tailwind customization

text

## 🎨 Design Highlights

### Services Section (Featured Component)
```tsx
// src/components/Services.tsx
import { motion } from 'framer-motion';
import { therapistData } from '@/constants/data';

export default function Services() {
  return (
    <section className="bg-gradient-to-b from-gray-50 to-white">
      {/* Animated service cards */}
      {therapistData.services.map((service) => (
        <motion.div 
          whileHover={{ scale: 1.03 }}
          className="bg-white shadow-lg rounded-xl overflow-hidden"
        >
          <Image 
            src={service.image} 
            alt={service.title}
            width={400}
            height={300}
            className="object-cover"
          />
          {/* Card content */}
        </motion.div>
      ))}
    </section>
  )
}
🛠️ Setup & Deployment
Local Development
Clone repository:

bash
git clone https://github.com/your-username/growmytherapy.git
cd growmytherapy
Install dependencies:

bash
npm install
Run development server:

bash
npm run dev
Environment Variables
Create .env.local:

env
NEXT_PUBLIC_SITE_URL=https://growmytherapy-blond.vercel.app
# Add any API keys if needed
Building for Production
bash
npm run build
Deployment Options
Vercel (Recommended):

Connect your GitHub repository

Automatic deployments on push

Edge Network benefits

Netlify:

bash
npm run build
netlify deploy
📝 Content Management
To update website content:

Services:
Edit src/constants/data.ts:

typescript
export const therapistData = {
  services: [
    {
      title: "New Service",
      description: "Service description...",
      image: "/images/services/new-service.jpg",
      price: "$XXX/session"
    }
  ]
};
Images:

Add new images to public/images/services/

Recommended size: 800x600px (WebP format preferred)

🤝 Contributing
We welcome contributions! Please:

Fork the repository

Create a feature branch (git checkout -b feature/improvement)

Commit changes (git commit -m 'Add new feature')

Push to branch (git push origin feature/improvement)

Open a Pull Request

📄 License
MIT License - see LICENSE for details.

📬 Contact
For inquiries or support:

Email: ankush210103@gmail.com
Project Link: https://github.com/ankush210103/growmytherapy.git


