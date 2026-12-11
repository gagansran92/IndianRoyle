import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  APILoadingStatus,
  APIProvider,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';

interface GoogleMapsConfigState {
  apiKey: string;
  keyChecked: boolean;
  apiStatus: APILoadingStatus;
  quotaExceeded: boolean;
  mapsReady: boolean;
}

const GoogleMapsConfigContext = createContext<GoogleMapsConfigState>({
  apiKey: '',
  keyChecked: false,
  apiStatus: APILoadingStatus.NOT_LOADED,
  quotaExceeded: false,
  mapsReady: false,
});

export function useGoogleMapsConfig() {
  return useContext(GoogleMapsConfigContext);
}

const GMP_LIBRARIES: Array<'marker' | 'streetView' | 'places' | 'maps3d'> = [
  'marker',
  'streetView',
  'places',
  'maps3d',
];

function GoogleMapsStatusBridge({
  apiKey,
  keyChecked,
  quotaExceeded,
  children,
}: {
  apiKey: string;
  keyChecked: boolean;
  quotaExceeded: boolean;
  children: ReactNode;
}) {
  const apiStatus = useApiLoadingStatus();
  const hasLoadError =
    quotaExceeded ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  const value = useMemo<GoogleMapsConfigState>(
    () => ({
      apiKey,
      keyChecked,
      apiStatus,
      quotaExceeded: hasLoadError,
      mapsReady: Boolean(apiKey) && apiStatus === APILoadingStatus.LOADED && !hasLoadError,
    }),
    [apiKey, keyChecked, apiStatus, hasLoadError],
  );

  return (
    <GoogleMapsConfigContext.Provider value={value}>
      {children}
    </GoogleMapsConfigContext.Provider>
  );
}

export function GoogleMapsRootProvider({ children }: { children: ReactNode }) {
  const [apiKey, setApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '',
  );
  const [keyChecked, setKeyChecked] = useState<boolean>(
    () => Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY),
  );
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  useEffect(() => {
    if (apiKey) {
      setKeyChecked(true);
      return;
    }
    let cancelled = false;
    fetch('/api/maps-config')
      .then((r) => (r.ok ? r.json() : { apiKey: '' }))
      .then((data) => {
        if (!cancelled) {
          if (data?.apiKey) setApiKey(String(data.apiKey));
          setKeyChecked(true);
        }
      })
      .catch(() => {
        if (!cancelled) setKeyChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  const fallbackValue = useMemo<GoogleMapsConfigState>(
    () => ({
      apiKey,
      keyChecked,
      apiStatus: APILoadingStatus.NOT_LOADED,
      quotaExceeded,
      mapsReady: false,
    }),
    [apiKey, keyChecked, quotaExceeded],
  );

  return apiKey ? (
    <APIProvider
      apiKey={apiKey}
      version="alpha"
      language="en"
      region="IN"
      libraries={GMP_LIBRARIES}
      onError={() => {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }}
    >
      <GoogleMapsStatusBridge
        apiKey={apiKey}
        keyChecked={keyChecked}
        quotaExceeded={quotaExceeded}
      >
        {children}
      </GoogleMapsStatusBridge>
    </APIProvider>
  ) : (
    <GoogleMapsConfigContext.Provider value={fallbackValue}>
      {children}
    </GoogleMapsConfigContext.Provider>
  );
}
