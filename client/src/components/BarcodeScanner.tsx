import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Camera, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface BarcodeScannerProps {
  onScan: (data: CADriverLicense) => void;
  onClose: () => void;
}

export interface CADriverLicense {
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  licenseNumber: string;
}

export function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsScanning(true);
      }
    } catch (error) {
      toast({
        title: "Camera Error",
        description: "Unable to access camera. Please check permissions.",
        variant: "destructive"
      });
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsScanning(false);
    }
  };

  const handleManualEntry = () => {
    // For MVP, provide a mock scan for demo purposes
    // In production, this would parse PDF417 barcode from CA driver license
    const mockData: CADriverLicense = {
      firstName: "Tim",
      lastName: "Smith",
      address: "123 Main St",
      city: "Los Angeles",
      state: "CA",
      zip: "90001",
      licenseNumber: "X1234567"
    };
    onScan(mockData);
    stopCamera();
    onClose();
  };

  return (
    <Card className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col">
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-xl font-bold">Scan Driver License</h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          data-testid="button-close-scanner"
        >
          <X className="w-6 h-6" />
        </Button>
      </div>
      
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="relative w-full max-w-md aspect-[4/3] bg-black rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          {isScanning && (
            <div className="absolute inset-0 border-4 border-primary/50">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-2 bg-primary animate-pulse" />
            </div>
          )}
        </div>
        
        <div className="mt-8 space-y-4 w-full max-w-md">
          <Button
            size="lg"
            className="w-full"
            onClick={handleManualEntry}
            data-testid="button-manual-scan"
          >
            <Camera className="w-5 h-5 mr-2" />
            Capture Scan (Demo)
          </Button>
          <p className="text-sm text-center text-muted-foreground">
            Position the barcode on the back of the CA driver license within the frame
          </p>
        </div>
      </div>
    </Card>
  );
}
