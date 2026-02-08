import { RECOMENDED_THEME_DATA } from "./RecomendedThemeData";
import { Card, Radio } from "antd";
import CustomButton from "../Button/MyButton";

const RECOMMENDED_THEME_KEYS = ["primary", "secondary", "tertiary", "background","primary-text", "secondary-text", "tertiary-text"]


const RecomendedTheme = ({ handleThemeSelect, selectedTheme, handleSave, }) => {
  return (
    <Card title="Recommended Themes" bordered={true}>
      <div className="flex gap-4">
        <Radio.Group
          defaultValue={selectedTheme?.name}
          onChange={(e) =>
            handleThemeSelect(
                RECOMENDED_THEME_DATA?.find((theme) => theme.name === e.target.value)
            )
          }
          value={selectedTheme?.name}
          className="flex gap-6 flex-wrap"
        >
          {RECOMENDED_THEME_DATA?.map((theme, index) => (
            <Radio
              key={index}
              value={theme.name}
              className="flex items-center gap-4 border p-4 rounded-lg min-w-80"
            >
              <div>
                <h4 className="text-lg font-semibold">{theme.name}</h4>
                <div
                  className="flex gap-2 mt-2"
                  style={{ display: "flex", gap: "10px" }}
                >
                  {RECOMMENDED_THEME_KEYS?.map((key) => (
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        backgroundColor: `rgb(${theme.colors[key]})`,
                        borderRadius: "50%",
                        border: "1px solid black",
                      }}
                    />
                  ))}
                </div>
              </div>
            </Radio>
          ))}
        </Radio.Group>
      </div>
      <div className="flex justify-center">
        <CustomButton onClick={handleSave} className="mt-4">
          Save Selected Theme
        </CustomButton>
      </div>
    </Card>
  );
};

export default RecomendedTheme;