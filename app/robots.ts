import { absoluteUrl, HAS_PUBLIC_SITE_URL } from "@/src/lib/site";
import { MetadataRoute } from "next";

export  default function robots():MetadataRoute.Robots{
    if(!HAS_PUBLIC_SITE_URL){
        return{
            rules:[{
                userAgent:"*",
                disallow:"/"
            }]
        }
    }

    return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // pages that need a login (nothing to index) and the API
        disallow: [
          "/api/",
          "/admin",
          "/wallet",
          "/inventory",
          "/orders",
          "/trades",
          "/messages",
          "/notifications",
          "/account",
          "/sign-in",
          "/sign-up",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}