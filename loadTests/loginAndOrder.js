import { sleep, check, fail } from "k6";
import http from "k6/http";
import jsonpath from "https://jslib.k6.io/jsonpath/1.0.2/index.js";

export const options = {
  cloud: {
    distribution: {
      "amazon:us:ashburn": {
        loadZone: "amazon:us:ashburn",
        percent: 100,
      },
    },
    apm: [],
  },
  thresholds: {
    checks: ["rate==1"],
  },
  scenarios: {
    Scenario_1: {
      executor: "ramping-vus",
      gracefulStop: "30s",
      stages: [
        { target: 5, duration: "30s" },
        { target: 15, duration: "1m" },
        { target: 10, duration: "30s" },
        { target: 0, duration: "30s" },
      ],
      gracefulRampDown: "30s",
      exec: "scenario_1",
    },
  },
};

export function scenario_1() {
  let response;
  const vars = {};

  // Login
  response = http.put(
    "https://pizza-service.ladyp-pizza.click/api/auth",
    JSON.stringify({
      email: __ENV.PIZZA_EMAIL,
      password: __ENV.PIZZA_PASSWORD,
    }),
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  if (
    !check(response, {
      "Login status equals 200": (r) => r.status === 200,
    })
  ) {
    fail("Login was not successful");
  }

  vars["token"] = jsonpath.query(response.json(), "$.token")[0];

  const headers = {
    Authorization: `Bearer ${vars["token"]}`,
    "Content-Type": "application/json",
  };

  sleep(6.1);

  // Get pizza menu
  response = http.get(
    "https://pizza-service.ladyp-pizza.click/api/order/menu",
    { headers },
  );

  // Get franchises
  response = http.get(
    "https://pizza-service.ladyp-pizza.click/api/franchise?page=0&limit=20&name=*",
    { headers },
  );

  sleep(12.5);

  // Get authenticated user
  response = http.get("https://pizza-service.ladyp-pizza.click/api/user/me", {
    headers,
  });

  sleep(3.5);

  // Purchase pizza
  response = http.post(
    "https://pizza-service.ladyp-pizza.click/api/order",
    JSON.stringify({
      items: [
        {
          menuId: 1,
          description: "Veggie",
          price: 0.0038,
        },
      ],
      storeId: "1",
      franchiseId: 1,
    }),
    { headers },
  );

  if (
    !check(response, {
      "Purchase status equals 200": (r) => r.status === 200,
    })
  ) {
    fail("Pizza purchase was not successful");
  }

  // Extract pizza JWT dynamically
  vars["pizzaJwt"] = jsonpath.query(response.json(), "$.jwt")[0];

  if (
    !check(vars["pizzaJwt"], {
      "Pizza JWT received": (token) =>
        typeof token === "string" && token.length > 0,
    })
  ) {
    fail("Pizza JWT was not received");
  }

  sleep(18.8);

  // Verify pizza JWT
  response = http.post(
    "https://pizza-factory.cs329.click/api/order/verify",
    JSON.stringify({
      jwt: vars["pizzaJwt"],
    }),
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  if (
    !check(response, {
      "Pizza verification status equals 200": (r) => r.status === 200,
    })
  ) {
    fail("Pizza verification failed");
  }
}
