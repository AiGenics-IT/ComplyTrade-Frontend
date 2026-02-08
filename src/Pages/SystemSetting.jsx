import React, { useState, useEffect } from 'react';
import { Card, Select, Button, Space, message, Divider, Alert } from 'antd';
import {
  SettingOutlined,
  RobotOutlined,
  SaveOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';

const { Option } = Select;

const SystemSetting = () => {
  const [ocrEngine, setOcrEngine] = useState('tesseract');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // OCR Engine options
  const ocrEngines = [
    {
      value: 'tesseract',
      label: '🚀 Tesseract',
      description: 'Fast, Default - Best for standard documents',
      speed: 'Fast',
      accuracy: 'Good',
    },
    {
      value: 'easyocr',
      label: '🎯 EasyOCR',
      description: 'High Accuracy - Better for complex layouts',
      speed: 'Medium',
      accuracy: 'Excellent',
    },
    {
      value: 'paddleocr',
      label: '🌐 PaddleOCR',
      description: 'Multi-language - Best for international documents',
      speed: 'Medium',
      accuracy: 'Very Good',
    },
  ];

  // Load saved setting from localStorage
  useEffect(() => {
    const savedEngine = localStorage.getItem('ocr_engine');
    if (savedEngine) {
      setOcrEngine(savedEngine);
    }
  }, []);

  const handleSave = () => {
    setLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      localStorage.setItem('ocr_engine', ocrEngine);
      setLoading(false);
      setSaved(true);
      message.success('OCR Engine setting saved successfully!');
      
      // Hide success message after 3 seconds
      setTimeout(() => setSaved(false), 3000);
    }, 500);
  };

  const getSelectedEngine = () => {
    return ocrEngines.find(engine => engine.value === ocrEngine);
  };

  const selectedEngine = getSelectedEngine();

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary m-0">
          ⚙️ System Settings
        </h1>
        <p className="text-base text-gray-600 mt-2">
          Configure system-wide settings for LC processing
        </p>
      </div>

      {/* OCR Engine Settings Card */}
      <Card
        title={
          <Space>
            <RobotOutlined className="text-primary text-xl" />
            <span className="text-lg font-semibold">OCR Engine Configuration</span>
          </Space>
        }
        className="rounded-xl max-w-3xl shadow-sm"
      >
        <div className="mb-6">
          <label className="block mb-3 font-semibold text-gray-800 text-base">
            Select OCR Engine
          </label>
          <Select
            value={ocrEngine}
            onChange={setOcrEngine}
            className="w-full"
            size="large"
          >
            {ocrEngines.map((engine) => (
              <Option key={engine.value} value={engine.value}>
                <div className="py-2">
                  <div className="text-base font-semibold mb-1">
                    {engine.label}
                  </div>
                  <div className="text-sm text-gray-600">
                    {engine.description}
                  </div>
                </div>
              </Option>
            ))}
          </Select>
        </div>

        {/* Engine Details */}
        {selectedEngine && (
          <div className="bg-primary/10 p-5 rounded-lg border border-secondary mb-6">
            <h4 className="m-0 mb-4 text-primary">
              Selected Engine Details
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-gray-600 mb-1">Engine</div>
                <div className="text-base font-semibold text-gray-800">
                  {selectedEngine.label}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Processing Speed</div>
                <div className="text-base font-semibold text-gray-800">
                  {selectedEngine.speed}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Accuracy</div>
                <div className="text-base font-semibold text-gray-800">
                  {selectedEngine.accuracy}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Best For</div>
                <div className="text-base font-semibold text-gray-800">
                  {selectedEngine.value === 'tesseract' && 'Standard Docs'}
                  {selectedEngine.value === 'easyocr' && 'Complex Layouts'}
                  {selectedEngine.value === 'paddleocr' && 'Multi-language'}
                </div>
              </div>
            </div>
          </div>
        )}

        <Divider />

        {/* Info Box */}
        <div className="bg-gray-100 p-4 rounded-lg mb-6 border border-gray-200">
          <h4 className="m-0 mb-3 text-gray-800 text-sm">
            ℹ️ Important Notes
          </h4>
          <ul className="m-0 pl-5 text-sm text-gray-600 leading-relaxed">
            <li>This setting applies to all new LC processing jobs</li>
            <li>Existing jobs will continue with their original engine</li>
            <li>Engine can be changed at any time without affecting past data</li>
            <li>Different engines may produce slightly different results</li>
          </ul>
        </div>

        {/* Save Button */}
        <div className="flex justify-end gap-3">
          <Button
            type="primary"
            size="large"
            icon={<SaveOutlined />}
            loading={loading}
            onClick={handleSave}
            className="bg-primary border-primary hover:bg-primary/90 font-semibold px-8"
          >
            Save Settings
          </Button>
        </div>
      </Card>

      {/* Additional Settings Placeholder */}
      <Card
        title={
          <Space>
            <SettingOutlined className="text-tertiary text-xl" />
            <span className="text-lg font-semibold">Additional Settings</span>
          </Space>
        }
        className="rounded-xl max-w-3xl mt-6 shadow-sm"
      >
        <div className="text-center py-10 text-gray-400">
          <SettingOutlined className="text-5xl mb-4" />
          <p>More settings coming soon...</p>
        </div>
      </Card>
    </div>
  );
};

export default SystemSetting;





// import React, { useState, useEffect } from 'react';
// import { Card, Select, Button, Space, message, Divider, Alert } from 'antd';
// import {
//   SettingOutlined,
//   RobotOutlined,
//   SaveOutlined,
//   CheckCircleOutlined,
// } from '@ant-design/icons';

// const { Option } = Select;

// const SystemSetting = () => {
//   const [ocrEngine, setOcrEngine] = useState('tesseract');
//   const [loading, setLoading] = useState(false);
//   const [saved, setSaved] = useState(false);

//   // OCR Engine options
//   const ocrEngines = [
//     {
//       value: 'tesseract',
//       label: '🚀 Tesseract',
//       description: 'Fast, Default - Best for standard documents',
//       speed: 'Fast',
//       accuracy: 'Good',
//     },
//     {
//       value: 'easyocr',
//       label: '🎯 EasyOCR',
//       description: 'High Accuracy - Better for complex layouts',
//       speed: 'Medium',
//       accuracy: 'Excellent',
//     },
//     {
//       value: 'paddleocr',
//       label: '🌐 PaddleOCR',
//       description: 'Multi-language - Best for international documents',
//       speed: 'Medium',
//       accuracy: 'Very Good',
//     },
//   ];

//   // Load saved setting from localStorage
//   useEffect(() => {
//     const savedEngine = localStorage.getItem('ocr_engine');
//     if (savedEngine) {
//       setOcrEngine(savedEngine);
//     }
//   }, []);

//   const handleSave = () => {
//     setLoading(true);
    
//     // Simulate API call
//     setTimeout(() => {
//       localStorage.setItem('ocr_engine', ocrEngine);
//       setLoading(false);
//       setSaved(true);
//       message.success('OCR Engine setting saved successfully!');
      
//       // Hide success message after 3 seconds
//       setTimeout(() => setSaved(false), 3000);
//     }, 500);
//   };

//   const getSelectedEngine = () => {
//     return ocrEngines.find(engine => engine.value === ocrEngine);
//   };

//   const selectedEngine = getSelectedEngine();

//   return (
//     <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
//       {/* Header */}
//       <div style={{ marginBottom: 32 }}>
//         <h1 style={{ fontSize: 32, fontWeight: 700, color: '#009591', margin: 0 }}>
//           ⚙️ System Settings
//         </h1>
//         <p style={{ fontSize: 16, color: '#666', marginTop: 8 }}>
//           Configure system-wide settings for LC processing
//         </p>
//       </div>

//       {/* OCR Engine Settings Card */}
//       <Card
//         title={
//           <Space>
//             <RobotOutlined style={{ color: '#009591', fontSize: 20 }} />
//             <span style={{ fontSize: 18, fontWeight: 600 }}>OCR Engine Configuration</span>
//           </Space>
//         }
//         style={{
//           borderRadius: 12,
//           maxWidth: 800,
//           boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
//         }}
//       >
//         <div style={{ marginBottom: 24 }}>
//           <label
//             style={{
//               display: 'block',
//               marginBottom: 12,
//               fontWeight: 600,
//               color: '#333',
//               fontSize: 15,
//             }}
//           >
//             Select OCR Engine
//           </label>
//           <Select
//             value={ocrEngine}
//             onChange={setOcrEngine}
//             style={{ width: '100%' }}
//             size="large"
//           >
//             {ocrEngines.map((engine) => (
//               <Option key={engine.value} value={engine.value}>
//                 <div style={{ padding: '8px 0' }}>
//                   <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>
//                     {engine.label}
//                   </div>
//                   <div style={{ fontSize: 13, color: '#666' }}>
//                     {engine.description}
//                   </div>
//                 </div>
//               </Option>
//             ))}
//           </Select>
//         </div>

//         {/* Engine Details */}
//         {selectedEngine && (
//           <div
//             style={{
//               background: '#E6F7F6',
//               padding: 20,
//               borderRadius: 8,
//               border: '1px solid #A6DAD8',
//               marginBottom: 24,
//             }}
//           >
//             <h4 style={{ margin: '0 0 16px 0', color: '#009591' }}>
//               Selected Engine Details
//             </h4>
//             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
//               <div>
//                 <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Engine</div>
//                 <div style={{ fontSize: 16, fontWeight: 600, color: '#333' }}>
//                   {selectedEngine.label}
//                 </div>
//               </div>
//               <div>
//                 <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Processing Speed</div>
//                 <div style={{ fontSize: 16, fontWeight: 600, color: '#333' }}>
//                   {selectedEngine.speed}
//                 </div>
//               </div>
//               <div>
//                 <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Accuracy</div>
//                 <div style={{ fontSize: 16, fontWeight: 600, color: '#333' }}>
//                   {selectedEngine.accuracy}
//                 </div>
//               </div>
//               <div>
//                 <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Best For</div>
//                 <div style={{ fontSize: 16, fontWeight: 600, color: '#333' }}>
//                   {selectedEngine.value === 'tesseract' && 'Standard Docs'}
//                   {selectedEngine.value === 'easyocr' && 'Complex Layouts'}
//                   {selectedEngine.value === 'paddleocr' && 'Multi-language'}
//                 </div>
//               </div>
//             </div>
//           </div>
//         )}

//         <Divider />

//         {/* Info Box */}
//         <div
//           style={{
//             background: '#f8f9fa',
//             padding: 16,
//             borderRadius: 8,
//             marginBottom: 24,
//             border: '1px solid #e8e8e8',
//           }}
//         >
//           <h4 style={{ margin: '0 0 12px 0', color: '#333', fontSize: 14 }}>
//             ℹ️ Important Notes
//           </h4>
//           <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: '#666', lineHeight: 1.8 }}>
//             <li>This setting applies to all new LC processing jobs</li>
//             <li>Existing jobs will continue with their original engine</li>
//             <li>Engine can be changed at any time without affecting past data</li>
//             <li>Different engines may produce slightly different results</li>
//           </ul>
//         </div>

//         {/* Save Button */}
//         <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
//           <Button
//             type="primary"
//             size="large"
//             icon={<SaveOutlined />}
//             loading={loading}
//             onClick={handleSave}
//             style={{
//               background: '#009591',
//               borderColor: '#009591',
//               fontWeight: 600,
//               paddingLeft: 32,
//               paddingRight: 32,
//             }}
//           >
//             Save Settings
//           </Button>
//         </div>
//       </Card>

//       {/* Additional Settings Placeholder */}
//       <Card
//         title={
//           <Space>
//             <SettingOutlined style={{ color: '#007C7B', fontSize: 20 }} />
//             <span style={{ fontSize: 18, fontWeight: 600 }}>Additional Settings</span>
//           </Space>
//         }
//         style={{
//           borderRadius: 12,
//           maxWidth: 800,
//           marginTop: 24,
//           boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
//         }}
//       >
//         <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
//           <SettingOutlined style={{ fontSize: 48, marginBottom: 16 }} />
//           <p>More settings coming soon...</p>
//         </div>
//       </Card>
//     </div>
//   );
// };

// export default SystemSetting;