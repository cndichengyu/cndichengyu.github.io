// import axios from "axios";
import fetchJsonp from "fetch-jsonp";

/**
 * 音乐播放器
 */

// 获取音乐播放列表
export const getPlayerList = async (server, type, id) => {
  const res = await fetch(
    `${import.meta.env.VITE_SONG_API}?server=${server}&type=${type}&id=${id}`,
  );
  const data = await res.json();

  if (data[0].url.startsWith("@")) {
    // eslint-disable-next-line no-unused-vars
    const [handle, jsonpCallback, jsonpCallbackFunction, url] = data[0].url.split("@").slice(1);
    const jsonpData = await fetchJsonp(url).then((res) => res.json());
    const domain = (
      jsonpData.req_0.data.sip.find((i) => !i.startsWith("http://ws")) ||
      jsonpData.req_0.data.sip[0]
    ).replace("http://", "https://");

    return data.map((v, i) => ({
      name: v.name || v.title,
      artist: v.artist || v.author,
      url: domain + jsonpData.req_0.data.midurlinfo[i].purl,
      cover: v.cover || v.pic,
      lrc: v.lrc,
    }));
  } else {
    return data.map((v) => ({
      name: v.name || v.title,
      artist: v.artist || v.author,
      // 网易云：直接使用官方外链（Meting 的 url 接口常失效），VIP/无版权歌曲会自动跳过
      url:
        server === "netease" && /[?&]id=(\d+)/.test(v.url)
          ? `https://music.163.com/song/media/outer/url?id=${v.url.match(/[?&]id=(\d+)/)[1]}.mp3`
          : v.url,
      cover: v.cover || v.pic,
      lrc: v.lrc,
    }));
  }
};

/**
 * 一言
 */

// 获取一言数据
export const getHitokoto = async () => {
  const res = await fetch("https://v1.hitokoto.cn");
  return await res.json();
};

/**
 * 天气
 */

// 获取高德地理位置信息
export const getAdcode = async (key) => {
  const res = await fetch(`https://restapi.amap.com/v3/ip?key=${key}`);
  return await res.json();
};

// 获取高德地理天气信息
export const getWeather = async (key, city) => {
  const res = await fetch(
    `https://restapi.amap.com/v3/weather/weatherInfo?key=${key}&city=${city}`,
  );
  return await res.json();
};

// 免费开源天气：BigDataCloud（IP 定位，免 Key）+ Open-Meteo（天气，免 Key）
const WMO_TEXT = {
  0: "晴", 1: "晴", 2: "多云", 3: "阴", 45: "雾", 48: "雾",
  51: "小毛毛雨", 53: "毛毛雨", 55: "大毛毛雨", 56: "冻毛毛雨", 57: "冻毛毛雨",
  61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "冻雨",
  71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒",
  80: "阵雨", 81: "阵雨", 82: "强阵雨", 85: "阵雪", 86: "强阵雪",
  95: "雷阵雨", 96: "雷阵雨伴冰雹", 99: "雷阵雨伴冰雹",
};
const WIND_DIR = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
// 风速 (m/s) 转蒲福风级
const BEAUFORT = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];

export const getOtherWeather = async () => {
  const loc = await fetch(
    "https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=zh",
  ).then((res) => res.json());
  const weather = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
      "&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms",
  ).then((res) => res.json());
  const cur = weather.current;
  const level = BEAUFORT.findIndex((v) => cur.wind_speed_10m < v);
  return {
    city: loc.city || loc.locality || loc.principalSubdivision || "未知地区",
    weather: WMO_TEXT[cur.weather_code] ?? "未知",
    temperature: Math.round(cur.temperature_2m),
    winddirection: WIND_DIR[Math.round(cur.wind_direction_10m / 45) % 8],
    windpower: level === -1 ? 12 : level,
  };
};
