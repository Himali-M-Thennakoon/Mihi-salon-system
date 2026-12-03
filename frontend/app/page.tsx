"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { apiRequest } from "@/lib/api";

export default function HomePage() {
  const [services, setServices] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest("/services")
      .then((data) => {
        setServices(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const categories = ["All", ...Array.from(new Set(services.map((s) => s.category)))];
  const filteredServices =
    selectedCategory === "All"
      ? services
      : services.filter((s) => s.category === selectedCategory);

  return (
    <div className="min-h-screen bg-pink-50/30">
      <Navbar />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-pink-100 via-rose-50 to-pink-100 py-16 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Elegance & Beauty at <span className="text-pink-700">Mihi Bridal & Beauty Salon</span>
          </h1>
          <p className="text-gray-600 text-lg mb-8">
            From dream Kandyan & Western bridal dressings to rejuvenating facials and hair styling — book your appointment online effortlessly.
          </p>
          <Link
            href="/register"
            className="bg-pink-700 text-white px-8 py-3 rounded-full text-lg font-semibold hover:bg-pink-800 transition shadow-md"
          >
            Book an Appointment Now
          </Link>
        </div>
      </section>

      {/* Services Catalog Section */}
      <section className="max-w-6xl mx-auto py-12 px-4">
        <h2 className="text-3xl font-bold text-center text-gray-800 mb-6">Our Salon Services</h2>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                selectedCategory === cat
                  ? "bg-pink-700 text-white"
                  : "bg-white text-gray-700 border border-pink-200 hover:bg-pink-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Service Cards */}
        {loading ? (
          <p className="text-center text-gray-500">Loading salon services...</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => (
              <div
                key={service.id}
                className="bg-white p-6 rounded-2xl shadow-sm border border-pink-100 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-pink-600 bg-pink-50 px-3 py-1 rounded-full">
                      {service.category}
                    </span>
                    {service.is_bridal && (
                      <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2 py-1 rounded">
                        Bridal
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mt-2">{service.name}</h3>
                  <p className="text-gray-600 text-sm mt-2">{service.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center">
                  <div>
                    <p className="text-lg font-bold text-pink-700">
                      Rs. {Number(service.price).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-400">Duration: {service.duration_minutes} mins</p>
                  </div>
                  <Link
                    href="/login"
                    className="bg-pink-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-pink-700"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}